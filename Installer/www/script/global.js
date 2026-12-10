function postCommand(url) {
    (async () => {
        const res = await fetch(url, {});
    })();
}

function onPrintPause() {
    if (confirm("Are your sure you want to pause printing?") == true) {
        postCommand('/cgi-bin/printer?pause');
    }
}

function onPrintResume() {
    if (confirm("Are your sure you want to resume printing?") == true) {
        postCommand('/cgi-bin/printer?resume');
    }
}

function onPrintCancel() {
    if (confirm("Are your sure you want to cancel printing?") == true) {
        postCommand('/cgi-bin/printer?cancel');
    }
}

function onPrintUpload() {
    let upload = document.getElementById('uploadFile');
    upload.onclick = function() {
        this.value = null;
    }
    upload.addEventListener('change', function(event) {
        const file = event.target.files[0];
        fetch('/cgi-bin/filesystem?upload=' + file.name, {
            method: 'POST',
            body: file
        })
        .then(function(response) {
            if (confirm("File was uploaded successfully, continue to print?") == true) {
                postCommand('/cgi-bin/printer?start=' + file.name);
            }
        })
        .catch(function(err) {
           console.log(`Error: $(err)`);
        });
    });
    document.getElementById('uploadFile').click();
}

let lightIsOn = false;

function onToggleLight() {
    if (lightIsOn) {
        postCommand('/cgi-bin/printer?lightoff');
    } else {
        postCommand('/cgi-bin/printer?lighton');
    }
    lightIsOn = !lightIsOn;
}

function initPage() {
    function refreshCameraURL() {
        var xhttp = new XMLHttpRequest();
        xhttp.onreadystatechange = function() {
            if (this.readyState == 4 && this.status == 200) {
                document.getElementById("liveCamera").src = xhttp.responseText;
            }
        };
        xhttp.open("GET", "cgi-bin/printer?camera", true);
        xhttp.send();
    }

    refreshCameraURL();
    initTouchscreen();
}
