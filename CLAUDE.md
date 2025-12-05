# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains a web-based **Metal Seal Part Number Decoder** system designed for industrial engineers to decode and verify specifications for metal seals from multiple manufacturers. The application is a pure client-side HTML/JavaScript tool with no backend dependencies.

**Location**: `/Users/johnny/CodePlay/PN decoder`

### Key Features
- Multi-manufacturer support (Parker, HTMS)
- 5-language support (English, Chinese, Russian, French, Spanish)
- Real-time part number decoding
- Dual unit system (Imperial/Metric conversions)
- Interactive examples and validation
- Comprehensive material and performance data lookup
- localStorage-based language preference persistence

## File Structure

```
PN decoder/
├── index.html                  # Landing page with manufacturer selection
├── parker-pn-decoder.html      # Parker Engineered Seals decoder
├── htms-pn-decoder.html        # High Tech Metal Seals decoder
├── i18n.js                     # Internationalization system
├── locales/                    # Translation files
│   ├── parker-en.json          # Parker English translations
│   ├── parker-zh.json          # Parker Chinese translations
│   ├── parker-ru.json          # Parker Russian translations
│   ├── parker-fr.json          # Parker French translations
│   ├── parker-es.json          # Parker Spanish translations
│   ├── htms-en.json            # HTMS English translations
│   ├── htms-zh.json            # HTMS Chinese translations
│   ├── htms-ru.json            # HTMS Russian translations
│   ├── htms-fr.json            # HTMS French translations
│   └── htms-es.json            # HTMS Spanish translations
├── favicon-16x16.png           # Favicon 16x16
├── favicon-32x32.png           # Favicon 32x32
├── apple-touch-icon.png        # iOS icon
├── icon-192.png                # Android icon
├── icon-512.png                # High-res icon
└── CLAUDE.md                   # This file
```

## Architecture

### Three-Page System

1. **index.html** - Landing/Router Page
   - Manufacturer selection interface
   - Brand cards with visual design
   - Loads specific decoders via iframe injection
   - Navigation: "← Back to Manufacturer Selection" button returns to home

2. **parker-pn-decoder.html** - Parker Decoder (Pro v2.3)
   - **Part Number Format**: `E/M + Type (2 chars) - Diameter (6 digits) - Section (2 digits) - Material (2 digits) - Temper (1 digit) - Finish (2-5 chars)`
   - **Example**: `ECI-003160-12-14-6-CPC`
   - **Data Source**: Parker Design Guide (Pages E-71 to E-77)
   - **Seal Types**: C-Rings (CI/CE), O-Rings (OI/ON/OP/OE/OM/OR), E-Rings (EI/EE), U-Rings (UI/UE), Spring Energized (SI/SE)
   - **Brand Colors**: Gold (`#fdb913`) primary, black (`#333333`) secondary

3. **htms-pn-decoder.html** - HTMS Decoder (Pro v2)
   - **Part Number Format**: `Type - Diameter (6 digits) - Section (decimal + code) - Materials (base/spring) - Heat Treatment - Plating (material + thickness)`
   - **Example**: `CI-009931-3.96M-2/0-1-SN50`
   - **Special Feature**: JCE (Jacketed C-Ring) with dual-layer thickness display
   - **Brand Colors**: Blue (`#005ca9`) primary, lighter blue (`#4a90e2`) secondary

### Design Pattern: Data-Driven Decoding

Both decoders follow this pattern:

1. **Regex Parsing**: Extract segments from part number string
2. **Lookup Tables**: Match codes to descriptions (JavaScript objects)
3. **Conditional Logic**: Apply manufacturer-specific rules
4. **Unit Conversion**: Calculate Imperial ↔ Metric conversions
5. **Performance Data**: Retrieve reference values from design tables
6. **Dynamic Rendering**: Update DOM with decoded information

### Internationalization (i18n) System

The application supports 5 languages with automatic translation:

**Supported Languages**:
- 🇬🇧 English (en) - Default
- 🇨🇳 Chinese (zh)
- 🇷🇺 Russian (ru)
- 🇫🇷 French (fr)
- 🇪🇸 Spanish (es)

**Architecture**:

1. **i18n.js** - Universal translation library
   - Async JSON loading via `fetch()`
   - DOM traversal for `data-i18n` attributes
   - localStorage persistence for language preference
   - Automatic initialization on page load
   - Language switcher management

2. **Translation Files** - `/locales/{product}-{lang}.json`
   - Flat key-value structure
   - Keys match `data-i18n` attribute values
   - Technical terms kept in English (materials, unit abbreviations)
   - Example structure:
   ```json
   {
     "pageTitle": "Parker Metal Seal Part Number Decoder (Pro v2.3)",
     "labelSealType": "Seal Type",
     "unitMetric": "Metric",
     "section1Title": "1. Seal Type & Size"
   }
   ```

3. **HTML Implementation**:
   - `<body data-translation-file="parker">` - Specifies which JSON file set to load
   - `<div data-i18n="pageTitle">` - Marks translatable text elements
   - Language switcher UI in top-right corner with flags
   - Active language highlighted with brand color

**Translation Keys Convention**:
- `pageTitle` - Page title (also updates `<title>` tag)
- `pageSubtitle` - Subtitle text
- `inputPlaceholder` - Input field placeholder
- `decodeButton` - Decode button text
- `examplesLabel` - "Try examples:" label
- `example*` - Example link labels
- `section*Title` - Section header (e.g., `section1Title`)
- `label*` - Field labels (e.g., `labelSealType`, `labelPressureDir`)
- `unit*` - Unit labels (e.g., `unitMetric`, `unitImperial`)
- `errorTitle` / `errorMessage` - Error display text

**Adding a New Language**:

1. Create translation files in `/locales/`:
   - `parker-{lang}.json`
   - `htms-{lang}.json`

2. Update language switcher in both decoder HTML files:
   ```html
   <a href="#" class="lang-btn" data-lang="de">
       <span class="lang-flag">🇩🇪</span> Deutsch
   </a>
   ```

3. Test all sections:
   - Page load with default language
   - Language switching via UI
   - localStorage persistence across page reloads
   - All UI elements translated correctly

**Technical Terms Policy**:
- Material names kept in English (e.g., "Alloy 718", "Stainless Steel 304")
- Unit abbreviations kept in English (e.g., "mm", "psi", "MPa")
- Rationale: International engineering standards compliance

**i18n.js API**:
```javascript
// Initialize (auto-called on page load)
await I18n.init('parker', 'en');

// Switch language programmatically
await I18n.switchLanguage('zh');

// Get translation for a key
const text = I18n.t('labelSealType');

// Listen for language change events
window.addEventListener('languageChanged', (e) => {
  console.log('Language changed to:', e.detail.lang);
});
```

## Coding Conventions

### JavaScript Structure

**Data Tables**:
- `sealTypes` / `sealDescriptions` - Seal type code to full description
- `materials` - Material code to alloy name mapping
- `tempers` / `heatTreatments` - Heat treatment codes
- `platings` / `platingMaterials` - Coating/plating materials
- `data_*` - Performance data by section code (nested objects with material-specific values)

**Helper Functions**:
- `toMM(inches)` - Convert inches to millimeters
- `toMicron(inches)` - Convert inches to microns
- `toNmm(lb_in)` - Convert lbs/in to N/mm
- `toMPa(psi)` - Convert PSI to MPa
- `toInch(mm)` - Convert millimeters to inches
- `fillExample(val)` - Pre-fill input with example part number
- `decodeParker()` / `decodeHTMS()` - Main decoding function

### CSS Architecture

**CSS Variables** (`:root`):
- Brand-specific colors defined at top
- Maintains visual consistency
- Easy theme switching

**Component Classes**:
- `.container` - Main content wrapper (max-width: 900px)
- `.input-group` - Flexbox for input + button
- `.result-section` - Hidden by default, shown after decode
- `.section-header` - Category headers with left border accent
- `.grid-row` - 2-column layout for label-value pairs
- `.unit-container` / `.unit-box` - Side-by-side unit displays
- `.tag` - Colored labels for codes
- `.highlight` - Emphasized values in brand colors

### Performance Data Structure

**Parker C-Ring Example**:
```javascript
data_CRing = {
  "12": {
    nom: "5/32",           // Nominal section (fraction)
    freeH: 0.156,          // Free height in inches
    tol: 0.003,            // Tolerance
    t: 0.024,              // Material thickness
    perf: {                // Performance by alloy
      "X750": {l:550, p:46500, s:0.006},  // l=load, p=pressure, s=springback
      "718": {l:600, p:53500, s:0.007},
      "Wasp": {l:550, p:41000, s:0.006}
    }
  }
}
```

**HTMS Special Case (JCE)**:
```javascript
jceThicknessMap = {
  "4.00": { jacket: 0.41, al: 0.20 }  // Dual-layer thickness
}
```

### Validation & Error Handling

**Parker Regex**: `/^([EM])([A-Z]{2})-?(\d{6})-?(\d{2})-?(\d{2})-?(\d)-?([A-Z0-9]{2,5})$/`
- Captures: Unit (E/M), Type (2 letters), Diameter, Section, Material, Temper, Finish
- Allows optional hyphens for flexibility

**HTMS Parsing**: Split by `-` delimiter, requires 6+ parts
- More flexible format than Parker
- Decimal section values (e.g., "3.96M")
- Material pairs separated by `/` (e.g., "2/0")

**Error Display**:
- `.error-msg` div with red background
- Shows format hints with example part numbers
- Hidden by default (`display: none`)

## Development Tasks

### Adding a New Manufacturer

1. **Create New Decoder HTML** (e.g., `technetics-pn-decoder.html`)
   - Copy structure from existing decoder
   - Update brand colors in `:root`
   - Define manufacturer-specific data tables
   - Implement regex for part number format
   - Write `decodeTechnetics()` function

2. **Update index.html**
   - Add new `.brand-card` in grid
   - Set `onclick="loadDecoder('technetics')"`
   - Add case in `loadDecoder()` function
   - Define brand colors in CSS `:root`

3. **Data Mapping**
   - Obtain official manufacturer catalog
   - Extract seal type codes, material codes, dimension tables
   - Create JavaScript lookup objects
   - Add performance data if available

### Modifying Existing Decoders

**Update Material Codes**:
- Locate `materials` object
- Add new entries: `"XX": "Alloy Name"`

**Update Performance Data**:
- Find appropriate `data_*` table (e.g., `data_ORing`)
- Add section code with structure matching existing entries
- Ensure material-specific performance values are included

**UI Enhancements**:
- All styling in `<style>` tag within HTML file
- Use existing CSS variable names for consistency
- Add new `.grid-row` for additional decoded fields
- Update `.section-header` to organize information

### Testing Part Numbers

**Parker Valid Examples**:
- `ECI-003160-12-14-6-CPC` - C-Ring, English, 718
- `EOI-002500-05-01-1-CPC` - O-Ring, Vented, Internal
- `ESI-003000-11-14-1-X` - Spring C-Ring, Unplated

**HTMS Valid Examples**:
- `CI-009931-3.96M-2/0-1-SN50` - C-Ring, Standard
- `OVI-009965-3.18M-3/0-1-S50` - O-Ring, Vented
- `JCE-005000-4.00M-2/E-1-S50` - Jacketed C-Ring (dual-layer)

**Invalid Patterns** (should show error):
- Missing segments: `ECI-003160-12`
- Wrong format: `123-ABC-XYZ`
- Empty input

## Common Pitfalls

### Unit Conversion Accuracy
- Always use helper functions (`toMM`, `toInch`, etc.)
- Maintain 3-4 decimal places for inches
- 2-3 decimal places for millimeters
- 1 decimal place for N/mm and MPa

### Data Lookup Failures
- Check if section code exists in table before accessing
- Provide fallback values: `"Unknown"`, `"Custom"`, `"N/A"`
- Display helpful messages: "未在标准表中找到" (Not found in standard table)

### Material-Specific Logic
- Parker: X-750, 718, Waspaloy have different performance data
- HTMS: SS group vs Ni group for O-Rings
- Always check material code before selecting performance data

### Vented vs Non-Vented (O-Rings)
- Parker: OI = Internal Vented (high pressure), ON = Non-Vented (blind)
- Use correct pressure value: `pV` for vented, `pNV` for non-vented
- Display configuration type in performance notes

## Browser Compatibility

- Pure HTML5/CSS3/ES6 JavaScript
- No external dependencies or frameworks
- Tested on Chrome, Safari, Firefox, Edge
- Mobile responsive (viewport meta tag included)
- Uses modern features:
  - CSS Grid
  - CSS Variables
  - Template literals
  - Array methods (`.match()`, `.split()`, `.includes()`)

## File Deployment

**Development**:
- Open `index.html` directly in browser
- No build process required
- Live server recommended for iframe testing (but not required)

**Production**:
- Upload all 3 HTML files to web server
- Ensure relative paths in `<iframe src="...">` are correct
- Optional: Minify JavaScript for performance
- Optional: Add Google Analytics in `<head>` if tracking needed

## Future Enhancements

### Planned Features
- **Technetics Decoder** - Currently "Coming Soon" placeholder
- **API Mode** - JSON response for programmatic access
- **PDF Export** - Generate specification sheets
- **History** - Save decoded part numbers locally
- **Comparison** - Side-by-side comparison of multiple part numbers

### Extension Points
- `loadDecoder()` function in index.html - add new cases
- CSS theme switching - use JavaScript to toggle `:root` variables
- Print stylesheet - add `@media print` rules
- Offline mode - use Service Workers for caching

## Related Projects

This decoder is part of a larger industrial content ecosystem:
- `Sonkit-Web/` - Metal seal industry content (technical articles)
- `ReeWui/` - Industrial automation content
- Refer to main `/Users/johnny/CodePlay/CLAUDE.md` for cross-project guidance

## Reference Materials

**Parker Data Source**: Parker Hannifin Design Guide, Pages E-71 to E-77
**HTMS Data Source**: High Tech Metal Seals Product Catalog (PDF-based tables)

For engineering decisions, always consult official manufacturer documentation.
