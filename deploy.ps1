<#
  deploy.ps1 — Déploie le portfolio sur le site Netlify EXISTANT « portfolio-tchamagamglenn ».

  Utilisation :
    .\deploy.ps1          -> déploiement de prévisualisation (URL temporaire)
    .\deploy.ps1 -Prod    -> déploiement en PRODUCTION (https://portfolio-tchamagamglenn.netlify.app)

  Le script ne crée jamais de site Netlify : il cible toujours le site ci-dessous.
#>
param(
  [switch]$Prod
)

$ErrorActionPreference = 'Stop'

# --- Paramètres -------------------------------------------------------------
# Site Netlify ciblé : ID du site existant « portfolio-tchamagamglenn ». Ne pas modifier.
$NetlifySite = 'fac597fa-5728-4aa4-8ece-10ec15b0d26c'
# Nom EXACT du CV lié sur le site : le remplacer en gardant ce nom.
$CvFile      = 'CV Glenn TCHAMAGAM Alternance Data.pdf'
# Dossier temporaire de déploiement, HORS du projet.
$OutDir      = Join-Path $env:TEMP 'portfolio-deploy'
# Racine du projet = dossier qui contient ce script.
$Root        = $PSScriptRoot

# --- 1. Dossier temporaire propre -------------------------------------------
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Path $OutDir | Out-Null

# --- 2. Copie des seuls fichiers du site ------------------------------------
# Toutes les pages .html de la racine (y compris les futures pages).
Get-ChildItem -Path $Root -Filter '*.html' -File | Copy-Item -Destination $OutDir

# Dossiers du site (uniquement s'ils existent).
foreach ($dir in @('css', 'js', 'assets')) {
  $src = Join-Path $Root $dir
  if (Test-Path $src) { Copy-Item -Path $src -Destination $OutDir -Recurse }
}

# CV PDF.
$cvSrc = Join-Path $Root $CvFile
if (Test-Path $cvSrc) { Copy-Item -LiteralPath $cvSrc -Destination $OutDir }

# Rien d'autre n'est copié : _archive/, .git/, .vscode/, .netlify/, deploy.ps1,
# .gitignore et les fichiers .md restent en dehors du déploiement.

# --- 3. Vérification des fichiers indispensables ----------------------------
foreach ($required in @('index.html', 'contact.html', $CvFile)) {
  if (-not (Test-Path -LiteralPath (Join-Path $OutDir $required))) {
    Write-Error "Fichier manquant dans le dossier de déploiement : $required. Déploiement annulé."
    exit 1
  }
}

Write-Host "Contenu déployé ($OutDir) :" -ForegroundColor Cyan
Get-ChildItem -Path $OutDir -Recurse -File |
  ForEach-Object { '  ' + $_.FullName.Substring($OutDir.Length + 1) }

# --- 4. Déploiement Netlify (toujours sur le site existant) -----------------
$netlifyArgs = @('deploy', "--dir=$OutDir", "--site=$NetlifySite", '--no-build', '--json')
if ($Prod) {
  $netlifyArgs += '--prod'
  Write-Host "Déploiement en PRODUCTION sur portfolio-tchamagamglenn..." -ForegroundColor Yellow
} else {
  Write-Host "Déploiement de PRÉVISUALISATION sur portfolio-tchamagamglenn..." -ForegroundColor Yellow
}

$raw = & netlify @netlifyArgs
if ($LASTEXITCODE -ne 0) {
  Write-Error "Échec du déploiement Netlify (code $LASTEXITCODE). Vérifiez « netlify status »."
  exit 1
}

# --- 5. Affichage de l'URL --------------------------------------------------
$result = ($raw | Out-String) | ConvertFrom-Json
if ($Prod) {
  Write-Host "En ligne : $($result.url)" -ForegroundColor Green
}
Write-Host "URL de ce déploiement : $($result.deploy_url)" -ForegroundColor Green
