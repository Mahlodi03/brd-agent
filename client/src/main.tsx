import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { AnswerPage } from "./components/AnswerPage";

const answerToken = window.location.pathname.match(/^\/answer\/([a-f0-9]+)$/)?.[1];

createRoot(document.getElementById("root")!).render(
  <StrictMode>{answerToken ? <AnswerPage token={answerToken} /> : <App />}</StrictMode>
);
