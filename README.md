# MyGym

App web per la palestra, pensata per il telefono e installabile come PWA: programmi di allenamento, sessione con esercizi da spuntare, timer di recupero e cardio, libreria esercizi con tutorial, cronologia. Funziona offline dopo la prima apertura. Uso personale, nessun account: i dati restano nel browser (IndexedDB). Da Impostazioni puoi esportarli e reimportarli in JSON.

Indirizzo: https://chiaracorbo.github.io/mygym/

## Sviluppo

```bash
npm install
npm run dev        # http://localhost:5173/mygym/
npm test           # test della logica (Vitest)
npm run build      # build di produzione in dist/
npm run preview    # serve dist/ su http://localhost:4173/mygym/
```

Il deploy su GitHub Pages parte da solo a ogni push su `main` (`.github/workflows/deploy.yml`).

Il brief del progetto e le decisioni prese sono in [`docs/brief.md`](docs/brief.md).

## Licenza

Codice con licenza MIT (vedi [`LICENSE`](LICENSE)). Anche i testi dei tutorial degli esercizi inclusi nell'app (`src/db/library.ts`) sono rilasciati con licenza MIT. Le icone dell'app sono disegnate da zero nel codice.
