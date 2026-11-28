const fs = require('fs');
const path = require('path');
const CleanCSS = require('clean-css');
const { minify } = require('terser');

async function build() {
    const cssSrc = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
    const cssOut = new CleanCSS({ level: 2 }).minify(cssSrc);
    fs.writeFileSync(path.join(__dirname, 'styles.min.css'), cssOut.styles, 'utf8');

    const jsSrc = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
    const jsOut = await minify(jsSrc, { compress: true, mangle: true });
    fs.writeFileSync(path.join(__dirname, 'app.min.js'), jsOut.code, 'utf8');

    const cssSaved = (((cssSrc.length - cssOut.styles.length) / cssSrc.length) * 100).toFixed(1);
    const jsSaved = (((jsSrc.length - jsOut.code.length) / jsSrc.length) * 100).toFixed(1);

    console.log(`CSS: ${cssSrc.length} B -> ${cssOut.styles.length} B (-${cssSaved}%)`);
    console.log(`JS : ${jsSrc.length} B -> ${jsOut.code.length} B (-${jsSaved}%)`);
}

build().catch((err) => {
    console.error(err);
    process.exit(1);
});
