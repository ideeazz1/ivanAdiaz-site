# The moving database in the /about offer card

`offer-scene.min.js` draws it on a plain canvas, with no 3D library. `scene.js` is the picture and motion, `page.js` handles the page: size, scrolling, dragging, and stopping when it is off screen.

To change it, edit those two files, then run from this folder and raise the `?v=` number in `about/index.html`:

    npx esbuild page.js --bundle --minify --target=es2020 --outfile=offer-scene.min.js

The still drawing in `index.html` shows when a visitor asks for less motion or scripts are off.

Method: the MotionSites 3D Website Builder skill (MIT). No MotionSites design, media or code is used.
