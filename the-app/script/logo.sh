#!/bin/bash

# automated logo setup script
# usage: bash script/logo.sh [company-name]
# example: bash script/logo.sh potentia

set -e # exit on error

# colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # no color

# validate argument
if [ -z "$1" ]; then
	echo -e "${RED}Error: Company name required${NC}"
	echo "Usage: bash script/logo.sh [company-name]"
	echo "Example: bash script/logo.sh potentia"
	exit 1
fi

COMPANY=$1
LOGOS_DIR="../.logo/$COMPANY"
PUBLIC_DIR="public"
LOGO_DIR="$PUBLIC_DIR/logo"

echo -e "${YELLOW}Setting up logos for: $COMPANY${NC}"
echo ""

# validate logos directory exists
if [ ! -d "$LOGOS_DIR" ]; then
	echo -e "${RED}Error: Logo directory not found: $LOGOS_DIR${NC}"
	exit 1
fi

# create logo directory if it doesn't exist
mkdir -p "$LOGO_DIR"

# detect logo files (base version without 1x/2x/3x suffix)
LOGO_BLACK_NOBKG="$LOGOS_DIR/${COMPANY}-logo-black-nobkg.svg"
LOGO_WHITE_NOBKG="$LOGOS_DIR/${COMPANY}-logo-white-nobkg.svg"
LOGO_BLACK_BKG="$LOGOS_DIR/${COMPANY}-logo-black-bkg.svg"
LOGO_WHITE_BKG="$LOGOS_DIR/${COMPANY}-logo-white-bkg.svg"

# validate required files exist
if [ ! -f "$LOGO_BLACK_NOBKG" ]; then
	echo -e "${RED}Error: Missing $LOGO_BLACK_NOBKG${NC}"
	exit 1
fi
if [ ! -f "$LOGO_WHITE_NOBKG" ]; then
	echo -e "${RED}Error: Missing $LOGO_WHITE_NOBKG${NC}"
	exit 1
fi
if [ ! -f "$LOGO_BLACK_BKG" ]; then
	echo -e "${RED}Error: Missing $LOGO_BLACK_BKG${NC}"
	exit 1
fi

echo -e "${GREEN}${NC} Found all required logo files"

# copy logos for UI (navbar/footer) - nobkg versions
cp "$LOGO_BLACK_NOBKG" "$LOGO_DIR/logo-black.svg"
cp "$LOGO_WHITE_NOBKG" "$LOGO_DIR/logo-white.svg"
echo -e "${GREEN}${NC} Copied UI logos to $LOGO_DIR/"

# check if SVG contains embedded raster images and generate PNGs if needed
echo ""
if grep -q "data:image" "$LOGO_DIR/logo-black.svg"; then
	echo "Detected embedded raster images in SVG - generating PNG versions for better Safari rendering..."
	npm install --save-dev --silent sharp >/dev/null 2>&1

	node -e "
const sharp = require('sharp');
const fs = require('fs');

const sizes = [
	{ suffix: '1x', size: 48 },
	{ suffix: '2x', size: 96 },
	{ suffix: '3x', size: 144 }
];

(async () => {
	for (const color of ['black', 'white']) {
		const logoPath = '$LOGOS_DIR/$COMPANY-logo-' + color + '-nobkg.svg';
		const svgBuffer = await fs.promises.readFile(logoPath);

		for (const { suffix, size } of sizes) {
			const outputPath = '$LOGO_DIR/logo-' + color + '-' + suffix + '.png';
			await sharp(svgBuffer)
				.resize(size, size, { fit: 'cover', position: 'center' })
				.png({ quality: 100, compressionLevel: 9 })
				.toFile(outputPath);
			console.log('   Generated $LOGO_DIR/logo-' + color + '-' + suffix + '.png (' + size + 'x' + size + ')');
		}
	}
})();
"
	npm uninstall --silent sharp >/dev/null 2>&1
	echo -e "${GREEN}${NC} Generated high-resolution PNG logos"
else
	echo "Pure SVG vectors detected - keeping SVG format (no PNG generation needed)"
fi

# install sharp temporarily for favicon generation
echo ""
echo "Installing sharp for favicon generation..."
npm install --save-dev --silent sharp >/dev/null 2>&1
echo -e "${GREEN}${NC} Installed sharp"

# generate favicons from background version (better visibility in browser tabs)
echo ""
echo "Generating favicons from background version..."
node -e "
const sharp = require('sharp');
const fs = require('fs');

const logoPath = '$LOGO_BLACK_BKG';
const publicDir = '$PUBLIC_DIR';

const sizes = [
	{ size: 16, name: 'favicon-16x16.png' },
	{ size: 32, name: 'favicon-32x32.png' },
	{ size: 64, name: 'favicon-64x64.png' },
	{ size: 128, name: 'favicon-128x128.png' },
	{ size: 192, name: 'favicon-192x192.png' },
	{ size: 512, name: 'favicon-512x512.png' },
];

(async () => {
	const svgBuffer = await fs.promises.readFile(logoPath);

	for (const { size, name } of sizes) {
		const outputPath = publicDir + '/' + name;
		await sharp(svgBuffer)
			.resize(size, size, {
				fit: 'cover',
				position: 'center',
			})
			.png({ quality: 100, compressionLevel: 9 })
			.toFile(outputPath);
		console.log('   Generated ' + publicDir + '/' + name + ' (' + size + 'x' + size + ')');
	}

	// generate favicon.ico (as PNG fallback - modern browsers prefer this)
	await sharp(svgBuffer)
		.resize(32, 32, { fit: 'cover', position: 'center' })
		.png({ quality: 100, compressionLevel: 9 })
		.toFile(publicDir + '/favicon.ico');
	console.log('   Generated ' + publicDir + '/favicon.ico (32x32)');
})();
"
echo -e "${GREEN}${NC} Generated favicons"

# generate apple touch icon from background version
echo ""
echo "Generating Apple touch icon..."
node -e "
const sharp = require('sharp');
const fs = require('fs');

const logoPath = '$LOGO_BLACK_BKG';
const publicDir = '$PUBLIC_DIR';

(async () => {
	const svgBuffer = await fs.promises.readFile(logoPath);
	const outputPath = publicDir + '/apple-touch-icon.png';

	await sharp(svgBuffer)
		.resize(180, 180, {
			fit: 'cover',
			position: 'center',
		})
		.png({ quality: 100, compressionLevel: 9 })
		.toFile(outputPath);

	console.log('   Generated ' + publicDir + '/apple-touch-icon.png (180x180)');
})();
"
echo -e "${GREEN}${NC} Generated Apple touch icon"

# generate OG image from nobkg white version (for social media)
echo ""
echo "Generating Open Graph image..."
node -e "
const sharp = require('sharp');
const fs = require('fs');

const logoPath = '$LOGO_WHITE_NOBKG';
const publicDir = '$PUBLIC_DIR';

(async () => {
	const svgBuffer = await fs.promises.readFile(logoPath);
	const outputPath = publicDir + '/og-image.png';

	// create dark professional background
	const background = await sharp({
		create: {
			width: 1200,
			height: 630,
			channels: 4,
			background: { r: 15, g: 23, b: 42, alpha: 1 },
		},
	})
		.png()
		.toBuffer();

	// resize logo to fit nicely
	const logo = await sharp(svgBuffer)
		.resize(600, 400, {
			fit: 'contain',
			background: { r: 0, g: 0, b: 0, alpha: 0 },
		})
		.toBuffer();

	// composite logo onto background
	await sharp(background)
		.composite([{ input: logo, gravity: 'center' }])
		.png()
		.toFile(outputPath);

	console.log('   Generated ' + publicDir + '/og-image.png (1200x630)');
})();
"
echo -e "${GREEN}${NC} Generated Open Graph image"

# uninstall sharp
echo ""
echo "Cleaning up..."
npm uninstall --silent sharp >/dev/null 2>&1
echo -e "${GREEN}${NC} Removed sharp dependency"

# summary
echo ""
echo -e "${GREEN}${NC}"
echo -e "${GREEN} Logo setup complete for $COMPANY!${NC}"
echo -e "${GREEN}${NC}"
echo ""
echo "Generated assets:"
echo "  • UI logos:      $LOGO_DIR/logo-{black,white}.svg"
echo "  • Favicons:      $PUBLIC_DIR/favicon*.{ico,png}"
echo "  • Apple icon:    $PUBLIC_DIR/apple-touch-icon.png"
echo "  • OG image:      $PUBLIC_DIR/og-image.png"
echo ""
