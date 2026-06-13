function batLine(text = "") {
  return String(text).replace(/[^\x20-\x7E]/g, "");
}

function buildBat(items, options = {}) {
  const publicMode = options.publicMode !== false;
  const safeItems = Array.isArray(items) ? items : [];
  const installable = safeItems.filter((item) => item.wingetId);
  const pwaItems = safeItems.filter((item) => item.pwaUrl);
  const batItems = safeItems.filter((item) => item.batUrl);
  const links = safeItems.filter((item) => item.url);
  const assisted = safeItems.filter((item) => !item.wingetId && !item.url && !item.pwaUrl && !item.batUrl);
  const actionItems = [...links, ...pwaItems, ...batItems, ...installable];
  const totalActions = actionItems.length;
  let actionStep = 1;
  const lines = [
    "@echo off",
    "chcp 65001 >nul",
    "setlocal EnableExtensions EnableDelayedExpansion",
    "cd /d \"%~dp0\"",
    "set \"RIF_TEMP=%TEMP%\\RIF-Installer\"",
    "if not exist \"%RIF_TEMP%\" mkdir \"%RIF_TEMP%\"",
    `set "RIF_PUBLIC_MODE=${publicMode ? "1" : "0"}"`,
    publicMode
      ? "set \"REPORT=%RIF_TEMP%\\RIF-Installateur-Rapport-%COMPUTERNAME%.txt\""
      : "set \"REPORT=%USERPROFILE%\\Desktop\\RIF-Installateur-Rapport-%COMPUTERNAME%.txt\"",
    "set \"RIF_PROGRESS_FILE=__RIF_PROGRESS_FILE__\"",
    "set /a OK_COUNT=0",
    "set /a SKIP_COUNT=0",
    "set /a FAIL_COUNT=0",
    "title RIF Informatique - Installateur logiciels",
    "echo ===============================================",
    "echo RIF Informatique - Installation logiciels",
    "echo 57 rue Racine, 69100 Villeurbanne",
    "echo Tel : 09 50 05 58 27",
    "echo ===============================================",
    "echo.",
    "echo RIF Installateur - Rapport > \"%REPORT%\"",
    "echo Date : %DATE% %TIME% >> \"%REPORT%\"",
    "echo PC : %COMPUTERNAME% >> \"%REPORT%\"",
    "echo Utilisateur : %USERNAME% >> \"%REPORT%\"",
    "echo Script : %~nx0 >> \"%REPORT%\"",
    "echo. >> \"%REPORT%\""
  ];

  if (totalActions) {
    lines.push("break > \"%RIF_PROGRESS_FILE%\"");
    actionItems.forEach((item, index) => {
      lines.push(`echo APP^|${index + 1}^|${batLine(item.name)}^|En attente...>> "%RIF_PROGRESS_FILE%"`);
    });
    lines.push("timeout /t 1 >nul");
  }

  if (installable.length) {
    lines.push(
      "echo ===============================================================",
      "echo RIF INSTALL : verification des droits administrateur",
      "echo Si Windows demande une autorisation, cliquez sur Oui.",
      "echo ===============================================================",
      "echo.",
      "net session >nul 2>nul",
      "if not \"!errorlevel!\"==\"0\" (",
      "  echo Ce fichier doit etre lance en administrateur.",
      "  echo Fermez cette fenetre et relancez le fichier RIF en acceptant l'autorisation Windows.",
      totalActions ? `  echo FINISH^|0^|1^|0^|${totalActions}>> "%RIF_PROGRESS_FILE%"` : "  rem Interface progression inactive",
      publicMode ? "  rem Pause masquee en mode client" : "  pause",
      "  exit /b 1",
      ")",
      "echo Mode administrateur detecte.",
      "echo Mode administrateur : OK >> \"%REPORT%\"",
      "echo.",
      "echo Verification de Winget...",
      "where winget >nul 2>nul",
      "if not \"!errorlevel!\"==\"0\" (",
      "  echo Winget n'est pas disponible sur ce PC.",
      "  echo Ouverture de la page officielle Microsoft pour installer Winget...",
      "  echo ECHEC : Winget absent >> \"%REPORT%\"",
      totalActions ? `  echo FINISH^|0^|1^|0^|${totalActions}>> "%RIF_PROGRESS_FILE%"` : "  rem Interface progression inactive",
      "  start \"\" \"https://aka.ms/getwinget\"",
      publicMode ? "  rem Pause masquee en mode client" : "  pause",
      "  exit /b 1",
      ")",
      "echo Winget disponible.",
      "echo Winget : OK >> \"%REPORT%\"",
      "echo."
    );
  }

  if (links.length) {
    lines.push("echo Ouverture des liens officiels :");
    links.forEach((item) => {
      lines.push("echo ===============================================================");
      lines.push(`echo [${actionStep}/${totalActions}] Lien officiel : ${batLine(item.name)}`);
      lines.push("echo ===============================================================");
      lines.push(`call :rif_status ${actionStep} "Ouverture du lien officiel..."`);
      lines.push(`start "" "${item.url}"`);
      lines.push(`echo RESULTAT : OK - lien officiel ${batLine(item.name)} >> "%REPORT%"`);
      lines.push("set /a OK_COUNT+=1");
      lines.push(`call :rif_status ${actionStep} "OK (lien ouvert)"`);
      actionStep += 1;
    });
    lines.push("echo.");
  }

  if (pwaItems.length) {
    lines.push("echo Installation des applications web :");
    pwaItems.forEach((item) => {
      lines.push("echo ===============================================================");
      lines.push(`echo [${actionStep}/${totalActions}] Application web : ${batLine(item.name)}`);
      lines.push("echo ===============================================================");
      lines.push(`call :rif_status ${actionStep} "Installation de l'application web..."`);
      lines.push(
        `powershell -NoProfile -ExecutionPolicy Bypass -Command "$url='${item.pwaUrl}'; $pf=[Environment]::GetFolderPath('ProgramFiles'); $pfx=[Environment]::GetFolderPath('ProgramFilesX86'); $paths=@((Join-Path $pf 'Google\\Chrome\\Application\\chrome.exe'), (Join-Path $pfx 'Google\\Chrome\\Application\\chrome.exe'), (Join-Path $pf 'Microsoft\\Edge\\Application\\msedge.exe'), (Join-Path $pfx 'Microsoft\\Edge\\Application\\msedge.exe')); $browser=$paths | Where-Object { Test-Path $_ } | Select-Object -First 1; if ($browser) { Start-Process $browser -ArgumentList ('--install-app=' + $url) } else { Start-Process $url }"`
      );
      lines.push(`echo RESULTAT : OK - application web ${batLine(item.name)} >> "%REPORT%"`);
      lines.push("set /a OK_COUNT+=1");
      lines.push(`call :rif_status ${actionStep} "OK (application web ouverte)"`);
      lines.push("echo.");
      actionStep += 1;
    });
  }

  if (batItems.length) {
    lines.push("echo Preparation des logiciels a installer depuis le site officiel :");
    batItems.forEach((item) => {
      lines.push("echo ===============================================================");
      lines.push(`echo [${actionStep}/${totalActions}] Telechargement officiel : ${batLine(item.name)}`);
      lines.push("echo ===============================================================");
      lines.push(`call :rif_status ${actionStep} "Ouverture de la page officielle..."`);
      lines.push(`start "" "${item.batUrl}"`);
      lines.push(`echo RESULTAT : OK - page officielle ${batLine(item.name)} >> "%REPORT%"`);
      lines.push("set /a OK_COUNT+=1");
      lines.push(`call :rif_status ${actionStep} "OK (page officielle ouverte)"`);
      actionStep += 1;
    });
    lines.push("echo.");
  }

  if (installable.length) {
    installable.forEach((item, index) => {
      lines.push("echo ===============================================================");
      lines.push(`echo Progression totale : ${actionStep}/${totalActions}`);
      lines.push(`echo Installation Winget : ${index + 1}/${installable.length}`);
      lines.push(`echo Logiciel : ${batLine(item.name)}`);
      lines.push("echo ===============================================================");
      lines.push(`title RIF Informatique - ${index + 1}/${installable.length} - ${batLine(item.name)}`);
      lines.push(`call :rif_status ${actionStep} "Vérification..."`);
      lines.push(`winget list --id ${item.wingetId} -e >nul 2>nul`);
      lines.push("if \"!errorlevel!\"==\"0\" (");
      lines.push(`  echo Deja installe - ignore : ${batLine(item.name)}`);
      lines.push(`  echo RESULTAT : DEJA INSTALLE - ${batLine(item.name)} (${item.wingetId}) >> "%REPORT%"`);
      lines.push("  set /a SKIP_COUNT+=1");
      lines.push(`  call :rif_status ${actionStep} "Déjà installé - ignoré"`);
      lines.push(") else (");
      lines.push(`  call :rif_status ${actionStep} "Installation..."`);
      lines.push(`  winget install --id ${item.wingetId} -e --silent --accept-package-agreements --accept-source-agreements`);
      lines.push("  if \"!errorlevel!\"==\"0\" (");
      lines.push(`    echo Installation correcte : ${batLine(item.name)}`);
      lines.push(`    echo RESULTAT : OK - ${batLine(item.name)} (${item.wingetId}) >> "%REPORT%"`);
      lines.push("    set /a OK_COUNT+=1");
      lines.push(`    call :rif_status ${actionStep} "OK (installé)"`);
      lines.push("  ) else (");
      lines.push(`    echo ECHEC installation : ${batLine(item.name)}`);
      lines.push(`    echo RESULTAT : ECHEC code !errorlevel! - ${batLine(item.name)} (${item.wingetId}) >> "%REPORT%"`);
      lines.push("    set /a FAIL_COUNT+=1");
      lines.push(`    call :rif_status ${actionStep} "Échec"`);
      lines.push("  )");
      lines.push(")");
      lines.push("echo.");
      actionStep += 1;
    });
  } else if (!links.length && !pwaItems.length && !batItems.length) {
    lines.push("echo Aucune application installable automatiquement n'a ete selectionnee.");
    lines.push("echo.");
  }

  if (assisted.length) {
    lines.push("echo Elements a gerer avec RIF :");
    assisted.forEach((item) => lines.push(`echo - ${batLine(item.name)}`));
    lines.push("echo.");
  }

  lines.push("echo ===============================================================");
  lines.push(`echo Resume installation : !OK_COUNT! / ${totalActions} reussies`);
  lines.push("echo Deja installees ou ignorees : !SKIP_COUNT!");
  lines.push("echo Echecs : !FAIL_COUNT!");
  lines.push("echo ===============================================================");
  lines.push("echo. >> \"%REPORT%\"");
  lines.push("echo =============================================================== >> \"%REPORT%\"");
  lines.push(`echo Resume installation : !OK_COUNT! / ${totalActions} reussies >> "%REPORT%"`);
  lines.push("echo Deja installees ou ignorees : !SKIP_COUNT! >> \"%REPORT%\"");
  lines.push("echo Echecs : !FAIL_COUNT! >> \"%REPORT%\"");
  lines.push("echo Fin : %DATE% %TIME% >> \"%REPORT%\"");
  lines.push("echo =============================================================== >> \"%REPORT%\"");
  if (totalActions) {
    lines.push(`echo FINISH^|!OK_COUNT!^|!FAIL_COUNT!^|!SKIP_COUNT!^|${totalActions}>> "%RIF_PROGRESS_FILE%"`);
  }
  lines.push(publicMode ? "echo Termine. Rapport interne cree :" : "echo Termine. Rapport cree sur le Bureau :");
  lines.push("echo %REPORT%");
  if (!publicMode) {
    lines.push("start notepad \"%REPORT%\"");
    lines.push("pause");
  }
  lines.push("exit /b");
  lines.push("");
  lines.push(":rif_status");
  lines.push("if defined RIF_PROGRESS_FILE echo STATUS^|%~1^|%~2>> \"%RIF_PROGRESS_FILE%\"");
  lines.push("exit /b 0");
  return `${lines.join("\r\n")}\r\n`;
}

module.exports = { buildBat };
