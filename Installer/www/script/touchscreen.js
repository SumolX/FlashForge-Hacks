function initTouchscreen() {
    const canvas = document.getElementById("touchScreen");
    const toggle = document.getElementById("btnTouch");
    const feedback = document.getElementById("touchFeedback");
    const context = canvas.getContext("2d");
    const image = context.createImageData(canvas.width, canvas.height);
    // The LCD is mounted 90 degrees counterclockwise from the 800x480 framebuffer.
    const width = canvas.height;
    const height = canvas.width;
    const endpoint = "/cgi-bin/touchscreen";
    const canAbort = typeof AbortController !== "undefined";
    const canTouch = canAbort && "PointerEvent" in window && window.top === window.self;
    let mode = "view";
    let generation = 0;
    let timer;
    let reading;
    let frame;
    let gesture;
    let sending = false;
    let pendingRepaint = null;

    function updateButton() {
        const enabled = mode === "touch";
        toggle.textContent = enabled ? "Disable touch" : "Enable touch";
        toggle.setAttribute("aria-pressed", String(enabled));
        toggle.disabled = !canTouch || mode === "arming" || (sending && !enabled);
        canvas.classList.toggle("touch-enabled", enabled);
    }

    function draw(bytes) {
        let dest = 0;
        for (let x = width - 1; x >= 0; x--) {
            for (let y = 0; y < height; y++) {
                const pos = 2 * (y * width + x);
                const low = bytes[pos], high = bytes[pos + 1];
                image.data[dest++] = high & 0xf8;
                image.data[dest++] = ((high & 7) << 5) | ((low & 0xe0) >> 3);
                image.data[dest++] = (low & 0x1f) << 3;
                image.data[dest++] = 255;
            }
        }
        context.putImageData(image, 0, 0);
    }

    function crcByte(crc, byte) {
        crc ^= byte << 24;
        for (let bit = 0; bit < 8; bit++) {
            crc = (crc << 1) ^ (crc & 0x80000000 ? 0x04c11db7 : 0);
        }
        return crc;
    }

    // POSIX cksum of lowercase RGB565 hex, matching the CGI's BusyBox hexdump.
    function regionChecksum(bytes, x, y) {
        const hex = "0123456789abcdef";
        const left = Math.max(0, x - 24), right = Math.min(width, x + 25);
        const top = Math.max(0, y - 24), bottom = Math.min(height, y + 25);
        let crc = 0;
        for (let row = top; row < bottom; row++) {
            for (let i = 2 * (row * width + left); i < 2 * (row * width + right); i++) {
                crc = crcByte(crc, hex.charCodeAt(bytes[i] >>> 4));
                crc = crcByte(crc, hex.charCodeAt(bytes[i] & 15));
            }
        }
        for (let n = 4 * (right - left) * (bottom - top); n > 0; n >>>= 8) {
            crc = crcByte(crc, n & 255);
        }
        return (~crc) >>> 0;
    }

    // Discard late reads from an earlier mode or from before the last tap.
    function stopReading() {
        clearTimeout(timer);
        if (reading) reading.abort();
        frame = null;
        gesture = null;
        pendingRepaint = null;
        return ++generation;
    }

    async function readFrame(version) {
        const controller = canAbort ? new AbortController() : null;
        reading = controller;
        const timeout = controller && setTimeout(() => controller.abort(), 4000);
        try {
            const url = mode === "view" ? "/menu.fb" : endpoint;
            const response = await fetch(url, { cache: "no-store", signal: controller && controller.signal });
            if (!response.ok) throw new Error("LCD unavailable");
            const bytes = new Uint8Array(await response.arrayBuffer());
            const size = width * height * 2;
            // Older /menu.fb captures can include padding after the visible image.
            if (bytes.length < size || (mode !== "view" && bytes.length !== size)) {
                throw new Error("Unexpected LCD image size");
            }
            if (version !== generation) return;
            draw(bytes);
            frame = bytes;
        } finally {
            clearTimeout(timeout);
            if (reading === controller) reading = null;
        }
    }

    function startMode(nextMode, message = "") {
        const version = stopReading();
        mode = nextMode;
        feedback.textContent = message;
        if (!canTouch) feedback.textContent = "Open the dashboard directly in a current browser to enable touch.";
        updateButton();
        if (!document.hidden) void refresh(version);
    }

    async function refresh(version) {
        try {
            await readFrame(version);
            if (version !== generation) return;
            if (mode === "arming") {
                mode = "touch";
                updateButton();
            }
            // An accepted tap can precede the visible change by several seconds.
            if (pendingRepaint) {
                const { x, y, region, deadline } = pendingRepaint;
                if (regionChecksum(frame, x, y) !== region) {
                    pendingRepaint = null;
                    feedback.textContent = "";
                } else if (performance.now() >= deadline) {
                    startMode("view", "No visible change. Check the screen before enabling touch again.");
                    return;
                }
            }
        } catch (error) {
            if (version !== generation) return;
            frame = null;
            if (mode !== "view") {
                startMode("view", "Touch unavailable. Check the printer and its connection.");
                return;
            }
        }
        if (version === generation) timer = setTimeout(() => refresh(version), 500);
    }

    async function sendTap(tap) {
        const version = stopReading();
        sending = true;
        feedback.textContent = "";
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 4500);
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                redirect: "error",
                headers: { "Content-Type": "application/x-ad4-touch" },
                body: new URLSearchParams({ x: tap.x, y: tap.y, region: tap.region }).toString(),
                signal: controller.signal,
            });
            if (version !== generation) return;
            if (response.status === 204) {
                pendingRepaint = { x: tap.x, y: tap.y, region: tap.region, deadline: performance.now() + 5000 };
                feedback.textContent = "Tap sent. Waiting for the screen to update.";
            } else if (response.status === 412 || response.status === 409) {
                feedback.textContent = "Refreshing the screen…";
            } else {
                throw new Error("Tap not confirmed");
            }
            await refresh(version);
            if (version !== generation) return;
            if (response.status === 412) feedback.textContent = "Screen changed. Check it and tap again.";
            if (response.status === 409) feedback.textContent = "Another tap is in progress. Try again.";
        } catch (error) {
            if (version === generation) startMode("view", "Tap not confirmed. Check the printer screen.");
        } finally {
            clearTimeout(timeout);
            sending = false;
            updateButton();
        }
    }

    toggle.addEventListener("click", () => startMode(mode === "touch" ? "view" : "arming"));
    canvas.addEventListener("pointerdown", event => {
        if (mode !== "touch" || !frame || sending || pendingRepaint || !event.isPrimary || event.button !== 0) return;
        const bounds = canvas.getBoundingClientRect();
        const u = (event.clientX - bounds.left) / bounds.width;
        const v = (event.clientY - bounds.top) / bounds.height;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) return;
        const x = width - 1 - Math.floor(v * width), y = Math.floor(u * height);
        gesture = {
            id: event.pointerId, left: event.clientX, top: event.clientY, time: event.timeStamp,
            x, y, region: regionChecksum(frame, x, y),
        };
    });
    document.addEventListener("pointerdown", event => { if (!event.isPrimary) gesture = null; }, true);
    function moved(event) {
        return Math.hypot(event.clientX - gesture.left, event.clientY - gesture.top) > 8;
    }
    canvas.addEventListener("pointermove", event => {
        if (gesture && event.pointerId === gesture.id && moved(event)) gesture = null;
    });
    for (const name of ["pointercancel", "pointerleave", "contextmenu"]) {
        canvas.addEventListener(name, () => { gesture = null; });
    }
    canvas.addEventListener("pointerup", event => {
        if (gesture && event.pointerId === gesture.id && !moved(event) && event.timeStamp - gesture.time < 600) {
            void sendTap(gesture);
        }
        gesture = null;
    });
    document.addEventListener("visibilitychange", () => startMode("view"));
    startMode("view");
}
