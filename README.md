# crear-trading-view-propio

Terminal de gráficos de cripto con datos públicos de Binance en directo. No necesita cuentas ni claves.

![Captura](captura.png)

## Usarlo

```bash
node src/build.js
```

Crea `mi-terminal.html`, un único archivo que se abre en el navegador. No se guarda en el repositorio porque se genera.

## Archivos

- `src/index.html`: la aplicación
- `src/lightweight-charts.js`: librería de gráficos de TradingView 5.4.0 (Apache 2.0)
- `src/build.js`: une ambos en `mi-terminal.html`
- `test/simulado.js`: pruebas con datos simulados; necesita Playwright

```bash
node test/simulado.js
```

## Pendiente

Dibujos, alertas por Telegram, backtesting y acciones.
