// Une la librería de gráficos y la aplicación en un único archivo.
const fs=require('fs'),p=require('path'),lib=fs.readFileSync(p.join(__dirname,'lightweight-charts.js'),'utf8');
fs.writeFileSync(p.join(__dirname,'../mi-terminal.html'),fs.readFileSync(p.join(__dirname,'index.html'),'utf8').replace('/*LIB*/',()=>lib));
