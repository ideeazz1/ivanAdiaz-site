# The moving database in the /about offer card

`offer-scene.min.js` draws it on a plain canvas, with no 3D library. `scene.js` is the picture and motion, the names, amounts and messages in it are made up and marked "Illustrative example", `page.js` handles the page: size, scrolling, dragging, and stopping when it is off screen.

To change it, edit those two files, then run from this folder and raise the `?v=` number in `about/index.html`:

    npx esbuild page.js --bundle --minify --loader:.svg=text --target=es2020 --outfile=offer-scene.min.js

Visitors who ask for less motion get one finished picture. The still drawing in `index.html` shows when scripts are off.

Text follows the page's English/Spanish switch. The Gmail, Outlook and Google Drive icons are the same files as in `experience/projects/motion/source/icons/`, unchanged.

Method: the MotionSites 3D Website Builder skill (MIT). No MotionSites design, media or code is used.

The five jobs, their records and the question at the end are the `JOBS` and `ASK` lists at the top of `scene.js`. The total adds up the records marked with a final `1`, so change an amount and the total follows. If the total for unbilled work or open payments changes, change the answers in `ASK` too.
