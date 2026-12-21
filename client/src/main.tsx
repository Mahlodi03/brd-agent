import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-serif/400.css";
import "@fontsource/ibm-plex-serif/400-italic.css";
import "@fontsource/ibm-plex-serif/600.css";
import "./index.css";
import App from "./App";
import { AnswerPage } from "./components/AnswerPage";
import { brand } from "./brand";

document.title = brand.name;

const answerToken = window.location.pathname.match(/^\/answer\/([a-f0-9]+)$/)?.[1];

createRoot(document.getElementById("root")!).render(
  <StrictMode>{answerToken ? <AnswerPage token={answerToken} /> : <App />}</StrictMode>
);
