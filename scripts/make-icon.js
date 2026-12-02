
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const toIco = require('to-ico');

async function buildIcon() {
  const svgPath = path.join(__dirname, '..', 'assets', 'vayfox.svg');
  const outputPath = path.join(__dirname, '..', 'assets', 'vayfox.ico');

  const svg = fs.readFileSync(svgPath);
  const sizes = [256, 128, 64, 48, 32, 16];

  const images = await Promise.all(
    sizes.map(size =>
      sharp(svg)
        .resize(size, size)
        .png()
        .toBuffer()
    )
  );

  const ico = await toIco(images);

  fs.writeFileSync(outputPath, ico);

  console.log('Vayfox Windows simgesi oluşturuldu!');
}

buildIcon().catch(error => {
  console.error(error);
  process.exit(1);
});
