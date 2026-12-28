# Dựng dist/ (bản đầy đủ, có F99Bridge.exe) và steam/ (bản Workshop, không có exe)
$ErrorActionPreference='Stop'; Set-Location $PSScriptRoot
function Invoke-Step { & $args[0] $args[1..($args.Count-1)]; if($LASTEXITCODE){ throw "Lỗi khi chạy: $args" } }
if(-not (Test-Path node_modules\three)){ npm install --no-audit --no-fund; if($LASTEXITCODE){ throw 'npm install lỗi' } }
$es='node_modules\esbuild\bin\esbuild'
Invoke-Step node $es src\main.js --bundle --minify --format=iife --target=chrome110 --outfile=dist\app.js
Invoke-Step node $es tools\project.mjs --bundle --platform=node --format=cjs --outfile=node_modules\.project.cjs --log-level=error
Invoke-Step node node_modules\.project.cjs
Copy-Item node_modules\three\LICENSE dist\LICENSE-three.txt -Force
New-Item -ItemType Directory -Force steam | Out-Null
foreach($f in 'app.js','index.html','style.css','project.json','preview.jpg','LICENSE-three.txt'){ Copy-Item "dist\$f" steam -Force }
Invoke-Step node node_modules\.project.cjs --steam
Invoke-Step "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize /codepage:65001 /out:dist\F99Bridge.exe '/r:System.dll,System.Windows.Forms.dll,System.Drawing.dll' src\Bridge.cs
