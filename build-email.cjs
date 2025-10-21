// build-email.cjs
const fs = require("fs");
const juice = require("juice");
const { minify } = require("html-minifier-terser");

const helpers = `
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
/* (same RESPONSIVE_CSS block as above) */
img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}
table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt}
a{text-decoration:none}
.mobile-hidden{display:block}.desktop-hidden{display:none}
.container{width:100%!important;max-width:600px!important}
.mobile-fluid,img.mobile-fluid{width:100%!important;height:auto!important}
.stack,.stack>tbody>tr>td{display:block!important;width:100%!important}
.px-16{padding-left:16px!important;padding-right:16px!important}
.pt-16{padding-top:16px!important}.fs-16{font-size:16px!important;line-height:22px!important}
.fs-14{font-size:14px!important;line-height:20px!important}.text-center-m{text-align:center!important}
@media only screen and (max-width:480px){.mobile-hidden{display:none!important;height:0!important;overflow:hidden!important}.desktop-hidden{display:block!important}.container{max-width:100%!important}}
@media only screen and (min-width:481px){.container{width:600px!important}}
</style>
`;

function injectHelpers(html) {
  if (!/<meta[^>]+name=["']viewport/i.test(html)) {
    html = html.replace(/<\/head>/i, helpers + "\n</head>");
  } else if (!/<style[\s>]/i.test(html)) {
    html = html.replace(
      /<\/head>/i,
      helpers.match(/<style[\s\S]*<\/style>/)[0] + "\n</head>"
    );
  }
  return html
    .replace(
      /<table([^>]*align=["']center["'][^>]*)width=["']600["']/i,
      '<table$1 width="600" class="container" style="max-width:600px;width:100%;"'
    )
    .replace(/<img(?![^>]*class=)/gi, '<img class="mobile-fluid"');
}

(async () => {
  const [, , input, output] = process.argv;
  const src = fs.readFileSync(input, "utf8");
  const withHelpers = injectHelpers(src);

  // Inline CSS but keep <style> (so @media still works)
  const inlined = juice(withHelpers, {
    preserveImportant: true,
    removeStyleTags: false,
    applyAttributesTableElements: true,
  });

  const minified = await minify(inlined, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    minifyCSS: true,
    removeComments: true,
    keepClosingSlash: true,
    html5: true,
  });

  fs.writeFileSync(output, minified);
  console.log("✅ Wrote", output);
})();
