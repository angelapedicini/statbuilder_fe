# StatBuilder — Documentazione Frontend

SPA che permette di fare domande in linguaggio naturale sul dataset Northwind e
riceve indietro report tabellari, panoramiche dei dati o descrizioni dei campi.

L'interfaccia è volutamente senza framework: TypeScript + DOM diretto, con
Tabulator solo per le tabelle. Il backend è l'unico che parla con l'LLM.

---

## 1. Stack

| Ambito | Scelta |
| --- | --- |
| Linguaggio | TypeScript 7 (`noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, ...) |
| Build / dev server | Vite 8 |
| UI | HTML + CSS + DOM API, nessun framework |
| Tabelle | Tabulator 6 (`tabulator-tables`) |
| Comunicazione | `fetch` verso l'API REST |
| Persistenza lato client | `sessionStorage` (solo contesto conversazione) |

Comandi:

```bash
npm run dev      # dev server Vite
npm run build    # tsc + vite build -> dist/
npm run preview  # anteprima build
```

Configurazione:

- `VITE_API_URL` in `.env.development` (locale) e `.env.production` (Render).
- `base: '/portfolio/statbuilder/'` in `vite.config.ts`: la build è pensata per
  essere servita da quella sottocartella.

---

## 2. Struttura

```
src/
  main.ts                     bootstrap: monta ChatApp su #app
  components/
    chat-app/                 orchestratore della schermata chat
    composer.ts               form di input, contatore, stato loading
    message-list/             bolle utente/assistente
    results-table.ts          wrapper Tabulator
    data-overview/            card delle aree dati
    field-description/        descrizioni raggruppate per tabella
  services/
    api.ts                    chiamate HTTP
    context-store.ts          lettura/scrittura del contesto in sessionStorage
  models/                     tipi condivisi (richieste, risposte, pipeline)
  utils/dom.ts                helper query/create elemento
  styles/                     base, chat, table
```

---

## 3. Panoramica oggetti

### Flusso di una domanda

1. `Composer` intercetta il submit e passa il testo a `ChatApp.handleSubmit`.
2. `ChatApp` aggiunge il messaggio utente e un messaggio assistente "in attesa".
3. Legge il contesto da `sessionStorage` (`loadContext`).
4. Chiama `POST /api/ask` con `{ question, context? }`.
5. In base al campo `kind` della risposta, delega il rendering:
   - `report` → tabella Tabulator (e il report entra nel contesto);
   - `overview` → card delle aree dati;
   - `fieldDescriptions` → descrizioni dei campi;
   - `clarification` → basta il testo dell'LLM.
6. In caso di errore mostra il messaggio nella bolla dell'assistente.

### Componenti UI

| Oggetto | Ruolo | File |
| --- | --- | --- |
| `ChatApp` | Orchestratore: monta il layout, gestisce submit, contesto e switch sul `kind`. | `components/chat-app/chat-app.ts` |
| `Composer` | Gestisce textarea, contatore caratteri, resize, stato loading e il valore corrente (`getValue`/`setValue`), usato anche dal click sui campi. | `components/composer.ts` |
| `MessageList` | Aggiunge bolle utente/assistente e fa scroll; restituisce i riferimenti DOM della bolla assistente. | `components/message-list/message-list.ts` |
| `AssistantMessageView` | Contenitore dei punti della bolla assistente: `content` e `attachment`. | `components/message-list/message-list.ts` |
| `ResultsTable` | Crea una tabella Tabulator da un array di righe (filtri, paginazione, colonne spostabili); le colonne sono l'unione delle chiavi di tutte le righe. | `components/results-table.ts` |
| `renderDataOverview` | Disegna le card delle aree dati; i campi cliccati finiscono nella textarea. | `components/data-overview/data-overview.ts` |
| `renderFieldDescriptions` | Raggruppa le descrizioni per tabella e scarta i campi non trovati. | `components/field-description/field-description.ts` |

Cliccando un campo dell'overview, `ChatApp.pickField` costruisce `Campo (Area)`:
se la textarea è vuota il testo parte con `Cosa contengono questi campi: `,
altrimenti il campo viene accodato con una virgola, mantenendo le maiuscole
originali.

La conversazione è una live region (`role="log"`, `aria-live="polite"`) e riceve
`aria-busy` durante l'attesa: le risposte vengono annunciate e lo stato di
caricamento è esposto agli screen reader.

### Servizi

| Funzione | Ruolo | File |
| --- | --- | --- |
| `askStatBuilder(question, context?)` | `POST /api/ask`, restituisce `AskResult` validato a runtime, lancia `Error` sul fallimento. | `services/api.ts` |
| `loadContext()` | Legge e valida il contesto, tiene gli ultimi 3 elementi. | `services/context-store.ts` |
| `addToContext(item)` | Accoda un report e scarta il più vecchio oltre il limite. | `services/context-store.ts` |
| `clearContext()` | Svuota il contesto. Disponibile, ma non ancora collegato a un pulsante. | `services/context-store.ts` |

`askStatBuilder` controlla lo status HTTP prima di interpretare il corpo, legge
con tolleranza errori JSON e non JSON (es. pagine HTML del proxy) e valida
`kind`/`data`: una risposta inattesa diventa un errore mostrato nella bolla,
non un crash silenzioso.

### Modelli principali

| Tipo | Cosa rappresenta |
| --- | --- |
| `AskRequest` | Corpo della richiesta: `{ question, context? }`. |
| `AskResult` | Unione discriminata su `kind`: `report` \| `overview` \| `fieldDescriptions` \| `clarification`. |
| `ContextItem` | Un elemento di contesto: `{ message, request }` (domanda originale + pipeline eseguita). |
| `PipelineRequest` | La richiesta di report "compilata" dall'LLM. |
| `ReportData` | `{ request, result }`: pipeline eseguita e righe restituite. |
| `PipelineTable` | Tabella + campi usati (`table`, `fields`). |
| `PipelineCalc` | Calcolo/alias (`alias`, `op`, `args`). |
| `PipelineAggregation` | Aggregazione (`func`, `column`, `alias`). |
| `PipelineGroup` | `group by` + aggregazioni (`by`, `aggregations`). |
| `FieldDescription` | Descrizione di tabella o campo (`name`, `found`, `tableLabel`, `fieldLabel`, `description`, `notes`). |
| `DataArea` | Area dati per la panoramica (`label`, `fields`). |
| `TableRow` | Una riga generica del report (`Record<string, unknown>`). |

Forma di `PipelineRequest`:

```ts
interface PipelineRequest {
  tables?: PipelineTable[] | null;
  calcs?: PipelineCalc[] | null;
  filters?: unknown[] | null;
  group?: PipelineGroup | null;
  postCalcs?: PipelineCalc[] | null;
  postFilters?: unknown[] | null;
  orderBy?: unknown | null;
  limit?: number | null;
}
```

`filters`, `postFilters` e `orderBy` sono ancora `unknown` perché il loro shape
non è stato tipizzato: il frontend li riceve e li rimanda al backend senza
interpretarli.

Nota: `DataArea` e `TableRow` sono definiti in `models/ask-result.ts`.

---

## Prossimi passi

- Aggiungere test automatici (es. Vitest) per le funzioni pure e per `context-store`.
- Aggiungere lint/controlli di formattazione in CI.
- Aggiungere un'azione "Nuova conversazione" che svuoti chat e contesto.

---

## 4. Session storage

### Cosa viene salvato

Un solo elemento:

| Chiave | Valore |
| --- | --- |
| `statbuilder.context` | JSON di `ContextItem[]`, dal più vecchio al più recente |

```ts
interface ContextItem {
  message: string;           // la domanda originale dell'utente
  request: PipelineRequest;  // la pipeline che il backend ha eseguito
}
```

Esempio:

```json
[
  {
    "message": "Mostrami i clienti con il numero totale dei loro ordini",
    "request": {
      "tables": [{ "table": "customers", "fields": ["company_name"] }],
      "group": {
        "by": ["customers.id"],
        "aggregations": [
          { "func": "count", "column": "orders.id", "alias": "ordini" }
        ]
      }
    }
  }
]
```

Regole:

- Si salvano **solo i report**, e solo se la risposta contiene una `request`.
- Non si salvano overview, descrizioni campi o chiarimenti: non sono pipeline.
- Massimo **3 elementi** (`MAX_ITEMS`): oltre, il più vecchio viene scartato.
- La lettura valida ogni elemento e ignora JSON rovinato o storage non
  disponibile, ripartendo da un contesto vuoto.

### Perché serve

L'API è **stateless**: ogni `POST /api/ask` porta solo la domanda corrente e,
opzionalmente, il contesto. Senza contesto una domanda di seguito come
"e solo per il 2025?" o "ordinali per fatturato" non avrebbe un riferimento.

Il contesto dà all'LLM:

- la **domanda originale** (`message`), per capire a cosa si riferisce
  ("quella richiesta", "gli stessi clienti");
- la **pipeline già eseguita** (`request`), cioè l'interpretazione strutturata
  della domanda, che può essere adattata invece di ripartire da zero.

### Perché solo `request` e non le righe

- La pipeline è piccola e descrive l'**intento**; le righe possono essere molte
  e sono già mostrate nella tabella.
- Evita di copiare dati aziendali nel browser e di gonfiare lo storage.
- Il backend può rieseguire la pipeline se gli servono i dati: al frontend non
  servono per il follow-up.

### Perché 3 elementi

Il backend usa al massimo 3 report precedenti (`MaxContextItems` in
`AskService`). Inviarne di più sarebbe inutile, quindi il frontend applica la
stessa finestra scorrevole. Se il limite cambia nel backend, va aggiornato
`MAX_ITEMS` in `context-store.ts`.

### Perché `sessionStorage` e non altro

| Alternativa | Perché no |
| --- | --- |
| `localStorage` | Resta per giorni/settimane: un contesto vecchio finirebbe in una conversazione nuova, con riferimenti sbagliati. |
| Memoria (variabile) | Si perde a ogni reload della pagina. |
| Cookie / sessioni server | L'app è pubblica e non ha login: non c'è una sessione utente da gestire. |

`sessionStorage` è il compromesso giusto:

- vive **per tab**: due schede aperte sono due conversazioni indipendenti;
- sopravvive al **reload** della stessa tab;
- si azzera alla **chiusura della tab**, quindi non lascia contesto appeso;
- non richiede alcun stato sul server.

### Cosa **non** viene salvato

- Le righe dei report.
- La cronologia completa della chat (le bolle vivono solo nel DOM).
- I campi selezionati nell'overview: la selezione vive solo nella textarea e
  non viene persistita.
- Token, URL API o altri dati sensibili.

### Robustezza

Tutte le operazioni su `sessionStorage` sono in `try/catch`. Se lo storage è
pieno, bloccato o il JSON è corrotto, l'app **non si blocca**: la domanda parte
semplicemente senza contesto. Per ripartire da zero basta chiudere la tab
oppure eseguire `sessionStorage.removeItem('statbuilder.context')`.
