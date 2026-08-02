const fs = require('fs');

/*
 * react-scripts depends on modules that depend on node-notifier. The problem is that the latter include Terminal.icns
 * for its Mac OS X notification native app, which is copyrighted by Apple. There has been an open issue since 2005
 * with no proper solution: https://github.com/mikaelbr/node-notifier/issues/71
 * We have therefore decided to remove that icon at install time.
 *
 * Errors in this script should be silently ignored in case that node-notifier suddenly decides to fix the problem.
 */
function removeNodeNotifierIcon() {
  const filename = './node_modules/node-notifier/vendor/mac.noindex/terminal-notifier.app/Contents/Resources/Terminal.icns';
  if (fs.existsSync(filename)) {
    fs.writeFile(filename, '', (err) => {
      if (err) {
        console.log(err);
      }
    });
  }
}

function patchFile(filename, replacements) {
  if (!fs.existsSync(filename)) return;

  let content = fs.readFileSync(filename, 'utf8');
  let changed = false;

  replacements.forEach(([pattern, replacement]) => {
    const next = content.replace(pattern, replacement);
    if (next !== content) {
      content = next;
      changed = true;
    }
  });

  if (changed) {
    fs.writeFileSync(filename, content);
    console.log(`Patched ${filename}`);
  }
}

function verifyFileContains(filename, marker) {
  if (!fs.existsSync(filename)) return;

  const content = fs.readFileSync(filename, 'utf8');
  if (!content.includes(marker)) {
    console.warn(`Patch verification failed for ${filename}: missing "${marker}"`);
  }
}

function patchFeCoreLogin() {
  const missingTokenAuthMessage =
    'Login API did not return data.tokenAuth. Check /api/graphql proxy target and backend response.';

  patchFile('./node_modules/@openimis/fe-core/src/actions.js', [
    [
      /tokenAuth\(username: \$username, password: \$password\) \{\n              refreshExpiresIn/,
      'tokenAuth(username: $username, password: $password) {\n              token\n              refreshExpiresIn',
    ],
    [
      /"X-CSRFToken": csrfToken\s*\n\s*\}\),/,
      '"X-CSRFToken": localStorage.getItem("csrfToken")\n          }),',
    ],
    [
      /(?:const tokenAuth = response\?\.payload\?\.data\?\.tokenAuth;\n\s*if \(!tokenAuth\) \{\n\s*throw new Error\("Login API did not return data\.tokenAuth\. Check \/api\/graphql proxy target and backend response\."\);\n\s*\}\n\s*const jwtToken = tokenAuth\.token;|const jwtToken = response\.payload\.data\.tokenAuth\.token;)/,
      `const tokenAuth = response?.payload?.data?.tokenAuth;\n        if (!tokenAuth) {\n          throw new Error("${missingTokenAuthMessage}");\n        }\n        const jwtToken = tokenAuth.token;`,
    ],
  ]);

  const distReplacements = [
    [
      /tokenAuth\(username: \$username, password: \$password\) \{\\n              refreshExpiresIn/,
      'tokenAuth(username: $username, password: $password) {\\n              token\\n              refreshExpiresIn',
    ],
    [
      /"X-CSRFToken": csrfToken/g,
      '"X-CSRFToken": localStorage.getItem("csrfToken")',
    ],
    [
      /(?:if \(!\(response && response\.payload && response\.payload\.data && response\.payload\.data\.tokenAuth\)\) \{\n\s*throw new Error\("Login API did not return data\.tokenAuth\. Check \/api\/graphql proxy target and backend response\."\);\n\s*\}\n\s*)*jwtToken = response\.payload\.data\.tokenAuth\.token;/,
      `if (!(response && response.payload && response.payload.data && response.payload.data.tokenAuth)) {\n              throw new Error("${missingTokenAuthMessage}");\n            }\n            jwtToken = response.payload.data.tokenAuth.token;`,
    ],
  ];

  patchFile('./node_modules/@openimis/fe-core/dist/index.es.js', distReplacements);
  patchFile('./node_modules/@openimis/fe-core/dist/index.js', distReplacements);
}

function patchFeCoreLoginLabels() {
  patchFile('./node_modules/@openimis/fe-core/src/pages/LoginPage.js', [
    [
      /label=\{formatMessage\("username\.label"\)\}/,
      'module="core.LoginPage"\n                        label="username.label"',
    ],
    [
      /label=\{formatMessage\("password\.label"\)\}/,
      'module="core.LoginPage"\n                        label="password.label"',
    ],
  ]);

  const replacements = [
    [
      /label: formatMessage\("username\.label"\),/g,
      'module: "core.LoginPage",\n    label: "username.label",',
    ],
    [
      /label: formatMessage\("password\.label"\),/g,
      'module: "core.LoginPage",\n    label: "password.label",',
    ],
  ];

  patchFile('./node_modules/@openimis/fe-core/dist/index.es.js', replacements);
  patchFile('./node_modules/@openimis/fe-core/dist/index.js', replacements);
}

function patchFeLocationUserGuard() {
  const replacements = [
    [
      /if \((?:this\.props\.user && )?this\.props\.user\.health_facility_id && !this\.props\.userHealthFacilityFullPath\) \{/g,
      'const user = this.props.user;\n      if (user && user.health_facility_id && !this.props.userHealthFacilityFullPath) {',
    ],
    [
      /this\.props\.fetchUserHealthFacilityFullPath\(this\.props\.modulesManager, this\.props\.user\.health_facility_id\);/g,
      'this.props.fetchUserHealthFacilityFullPath(this.props.modulesManager, user.health_facility_id);',
    ],
    [
      /user: !!state\.core\.user && state\.core\.user\.i_user,/g,
      'user: state.core && state.core.user && state.core.user.i_user ? state.core.user.i_user : null,',
    ],
    [
      /userHealthFacilityFullPath: state\.loc\.userHealthFacilityFullPath/g,
      'userHealthFacilityFullPath: state.loc ? state.loc.userHealthFacilityFullPath : null',
    ],
  ];

  patchFile('./node_modules/@openimis/fe-location/dist/index.es.js', replacements);
  patchFile('./node_modules/@openimis/fe-location/dist/index.js', replacements);
  verifyFileContains(
    './node_modules/@openimis/fe-location/dist/index.es.js',
    'if (user && user.health_facility_id && !this.props.userHealthFacilityFullPath)',
  );
  verifyFileContains(
    './node_modules/@openimis/fe-location/dist/index.js',
    'if (user && user.health_facility_id && !this.props.userHealthFacilityFullPath)',
  );
}

removeNodeNotifierIcon();
patchFeCoreLogin();
patchFeCoreLoginLabels();
patchFeLocationUserGuard();
