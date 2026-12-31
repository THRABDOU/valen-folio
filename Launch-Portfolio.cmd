@echo off
setlocal
pushd "%~dp0" || (echo Cannot reach portfolio folder. & pause & exit /b 1)
where node.exe >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
node -e "const p=require('./package.json');if(p.name!=='valen-folio'||p.scripts.admin!=='node admin-server.js'||!require('fs').existsSync('package-lock.json')||!require('fs').existsSync('admin-server.js')||Number(process.versions.node.split('.')[0])<22)process.exit(1)"
if errorlevel 1 goto missing
node -e "const fs=require('fs');try{for(const d of ['vite','sharp','express','@vitejs/plugin-react'])require.resolve(d);require('sharp');if(fs.statSync('package-lock.json').mtimeMs>fs.statSync('node_modules/.package-lock.json').mtimeMs)process.exit(1)}catch{process.exit(1)}"
if not errorlevel 1 goto launch
call npm.cmd ci --no-audit --no-fund
if errorlevel 1 goto failed
:launch
call npm.cmd run admin
if errorlevel 1 goto failed
popd
exit /b 0
:missing
echo Check Node 24 LTS, npm and the valen-folio project files.
popd
pause
exit /b 1
:failed
set "result=%errorlevel%"
popd
pause
exit /b %result%
