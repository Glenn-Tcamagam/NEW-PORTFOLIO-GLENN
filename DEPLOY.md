# Mettre à jour le CV et redéployer

1. Remplacer `CV Glenn TCHAMAGAM Alternance Data.pdf` à la racine par la nouvelle version, **en gardant exactement le même nom**.
2. `git add .` puis `git commit -m "maj CV"` puis `git push`.
3. `.\deploy.ps1` pour un déploiement de prévisualisation (vérifier l'URL affichée).
4. `.\deploy.ps1 -Prod` pour mettre en production sur https://portfolio-tchamagamglenn.netlify.app.
5. Si PowerShell bloque le script : `powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -Prod`.
