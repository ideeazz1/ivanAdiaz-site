# The moving database in the /about offer card

`offer-scene.min.js` draws it on a plain canvas, with no 3D library. `scene.js` is the picture and motion, the names, amounts and messages in it are made up and marked "Example data", `page.js` handles the page: size, scrolling, dragging, and stopping when it is off screen.

To change it, edit those two files, then run from this folder and raise the `?v=` number in `about/index.html`:

    npx esbuild page.js --bundle --minify --loader:.svg=text --target=es2020 --outfile=offer-scene.min.js

Visitors who ask for less motion get one finished picture. The still drawing in `index.html` shows when scripts are off.

Text follows the page's English/Spanish switch. The Gmail and Outlook icons are the same files as in `experience/projects/motion/source/icons/`, unchanged.

Method: the MotionSites 3D Website Builder skill (MIT). No MotionSites design, media or code is used.
