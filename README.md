# FlashForge-Hacks
This project contains a set of scripts trying to provide additional features and functionality not implemented by the official firmware.  It is an experimental research project and should be treated as such.

1. Adds `dropbear` SSH service to your printer
2. Adds `httpd` WEB service to your printer.
3. Updates the `root` password to `flashforge`

# FlashForge Adventurer 4 Dashboard
* Desktop View
  
![Desktop](Images/Desktop-ADV4-Dashboard.png)

* Mobile View
  
![Mobile](Images/Mobile-ADV4-Dashboard.png)

### Touch the printer screen from a browser

Open the dashboard directly and select **Enable touch** below the live camera.
The red outline shows that a click or a single tap will operate the printer.
Select **Disable touch** to return to viewing. Opening the page or returning
to a hidden tab starts in view-only mode. Touch works during a print as well as
when idle, so use this dashboard on a trusted LAN.

The dashboard checks the area around your tap against the current LCD before
sending it. If that area changed, check the refreshed screen and tap again.
After a tap is accepted, the dashboard waits for the tapped area to change
before accepting another tap. If it still looks the same after five seconds,
the dashboard returns to view-only mode. Check the screen before enabling touch again.
If the connection drops after a tap, check the printer screen before trying again.
Touch requires the Adventurer 4's 800 × 480 RGB565 framebuffer, TSC2007
touchscreen and tslib calibration. If touch is unavailable, the LCD preview
continues using the existing `menu.fb` feed. Touch was tested on one Adventurer 4
reporting firmware v2.2.4.

# ATTENTION (PROCEED AT YOUR OWN RISK)
While this installer package will add a SSH and HTTPD Services to your printer and modifies the root password to `flashforge` it does this by modifying the `auto_run.sh` script file which is used by the printer to manages updates and execute your printer's official software.

There is ALWAYS a POSSIBILITY that an error could occur during installation and thus I am not responsible nor am I liable for rendering your printer useless.  While we do have some safeguards in place to prevent errors from happening during installation, PROCEED AT YOUR OWN RISK!

Lastly, since the Adventurer 4 runs busybox, this also means your are running with ROOT PRIVILEGES and have the ability to BRICK your printer again am I not responsible nor am I liable for any damages that YOU may incur by using this software!

# Target (Adventurer 4)
I have only tested against the Adventurer4-2.2.4-2.3-20230216 and the files used by this installer are based on the contents of the official firmware.  I have heavily modified the `flashforge_init.sh` script in order to install both the SSH and HTTPD services and reused their `play` application to generate the upgrade completion tones.  The original official firmware files used can be found within the `Firmware` directory.

# Installation
* Copy all contents from the `Installer` directory and place them in the root of the USB flash disk.
* Power OFF printer and insert USB flash disk.
* Power ON printer
  * Printer will display upgrade in progress.
  * Wait until display shows upgrade completed and plays a melody.
* Power OFF printer and remove USB flash disk.
* Power ON printer
  * Use your favorite SSH client to access the filesystem remotely!
  * Use your favorite Browser to view your printer's camera and UI!
  * Use OrcaSlicer's Device tab to view your prints in real-time!

# Installation had no effect... lets debug!
* If for some reason the update does not take effect, then execute the following steps and report back!
  * Rename `flashforge_init.sh` -> `flashforge_init.sh.bak` on the root of the USB stick.
  * Rename `flashforge_init.sh.debug` -> `flashforge_init.sh` on the root of the USB stick.
  * Rerun the `Installation` procedure.
  * Report back with the `log.txt` stored on the root of the USB stick.

# Subscribe
If you enjoyed this work and would like to stay up to date on any future findings please feel free to join my patreon.

[<img src="https://brandlogos.net/wp-content/uploads/2021/12/Patreon_logo_old-1536x352.png" width="88" height="20"/>](https://patreon.com/sumolx?utm_medium=unknown&utm_source=join_link&utm_campaign=creatorshare_creator&utm_content=copyLink)
