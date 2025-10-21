// Simple CSS inliner for browser use
// This is a simplified version that handles basic CSS inlining

function parseCSS(css) {
  const rules = [];
  const ruleRegex = /([^{]+)\{([^}]+)\}/g;
  let match;

  while ((match = ruleRegex.exec(css)) !== null) {
    const selector = match[1].trim();
    const properties = match[2].trim();

    if (selector && properties && !selector.startsWith("@")) {
      rules.push({ selector, properties });
    }
  }

  return rules;
}

function extractStyles(html) {
  const styles = [];
  const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let match;

  while ((match = styleRegex.exec(html)) !== null) {
    styles.push(match[1]);
  }

  return styles.join("\n");
}

function inlineStyles(html) {
  // Create a temporary DOM
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // Extract all CSS
  const styleElements = doc.querySelectorAll("style");
  const allCSS = Array.from(styleElements)
    .map((el) => el.textContent)
    .join("\n");

  // Parse CSS rules (excluding media queries and other at-rules)
  const rules = parseCSS(allCSS);

  // Apply styles to matching elements
  rules.forEach((rule) => {
    try {
      const elements = doc.querySelectorAll(rule.selector);
      elements.forEach((element) => {
        const existingStyle = element.getAttribute("style") || "";
        const newStyles = rule.properties
          .split(";")
          .filter((prop) => prop.trim())
          .map((prop) => prop.trim())
          .join("; ");

        // Merge styles (existing takes precedence)
        const merged = existingStyle
          ? `${existingStyle}; ${newStyles}`
          : newStyles;

        element.setAttribute("style", merged);
      });
    } catch (e) {
      // Skip invalid selectors
      console.warn("Invalid selector:", rule.selector);
    }
  });

  // Return the modified HTML
  return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
}

function processEmailHTML(html) {
  const RESPONSIVE_CSS = `
img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt}
a{text-decoration:none}
.mobile-hidden{display:block}.desktop-hidden{display:none}
.container{width:600px!important;max-width:600px!important}
.mobile-fluid,img.mobile-fluid{width:100%!important;height:auto!important}
.stack,.stack>tbody>tr>td{display:block!important;width:100%!important}
.px-16{padding-left:16px!important;padding-right:16px!important}
.pt-16{padding-top:16px!important}.fs-16{font-size:16px!important;line-height:22px!important}
.fs-14{font-size:14px!important;line-height:20px!important}.text-center-m{text-align:center!important}
@media only screen and (max-width:600px){.mobile-hidden{display:none!important;height:0!important;overflow:hidden!important}.desktop-hidden{display:block!important}.container{max-width:100%!important;width:100%!important}}
`;

  const helpers = `
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${RESPONSIVE_CSS}
</style>
`;

  // Check if viewport meta tag exists
  if (!/<meta[^>]+name=["']viewport/i.test(html)) {
    html = html.replace(/<\/head>/i, helpers + "\n</head>");
  } else if (!/<style[\s>]/i.test(html)) {
    // Add style if it doesn't exist
    const styleBlock = helpers.match(/<style[\s\S]*?<\/style>/)[0];
    html = html.replace(/<\/head>/i, styleBlock + "\n</head>");
  }

  // Force body to have smoked white background - remove any existing inline styles first
  html = html.replace(
    /<body[^>]*>/i,
    '<body style="margin:0;padding:0;background-color:#f5f5f5!important;width:100%!important;">'
  );

  // Add responsive classes to tables with width="600" and ensure they stay 600px
  html = html.replace(
    /<table([^>]*?)width=["']600["']/gi,
    '<table$1 width="600" class="container" style="max-width:600px!important;width:600px!important;margin:0 auto!important;"'
  );

  // Add mobile-fluid class to images that don't have a class
  html = html.replace(/<img(?![^>]*class=)/gi, '<img class="mobile-fluid"');

  // Inline CSS styles
  const inlined = inlineStyles(html);

  return inlined;
}

// Export for use in browser
window.processEmailHTML = processEmailHTML;
