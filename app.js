"use strict";

const seed = [
  { id: "CO-101", kind: "condition", site: "Unidade Vale Claro", title: "Entregar relatório de monitoramento da água", days: -8 },
  { id: "CO-102", kind: "condition", site: "Pátio Ipê Azul", title: "Registrar inspeção do sistema de drenagem", days: -2 },
  { id: "CO-103", kind: "condition", site: "Unidade Vale Claro", title: "Atualizar controle de resíduos", days: 7 },
  { id: "LA-201", kind: "license", site: "Estação Serra Branca", title: "Licença de operação", days: 13 },
  { id: "CO-104", kind: "condition", site: "Estação Serra Branca", title: "Entregar relatório de cobertura vegetal", days: 25 },
  { id: "LA-202", kind: "license", site: "Unidade Vale Claro", title: "Licença de operação", days: 52 },
  { id: "CO-105", kind: "condition", site: "Pátio Ipê Azul", title: "Atualizar registros de capacitação ambiental", days: 72 },
  { id: "LA-203", kind: "license", site: "Pátio Ipê Azul", title: "Licença de instalação", days: 103 },
  { id: "CO-106", kind: "condition", site: "Estação Serra Branca", title: "Registrar vistoria do pátio", days: -14 },
];
const initial = ["CO-106"];
const statusLabels = { future: "No prazo", soon: "Vence em breve", late: "Em atraso", done: "Concluída" };
const kindLabels = { license: "Licença", condition: "Condicionante" };
const formatDate = new Intl.DateTimeFormat("pt-BR");
const storageKey = "paulo-demo-gestao-ambiental-v1";
const records = document.querySelector("#records");
const search = document.querySelector("#search");
const kind = document.querySelector("#kind");
const status = document.querySelector("#status");
const reset = document.querySelector("#reset");
const feedback = document.querySelector("#feedback");

function readCompletion() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      return new Set(seed.filter(item => item.kind === "condition" && saved.includes(item.id)).map(item => item.id));
    }
  } catch {
    return new Set(initial);
  }
  return new Set(initial);
}

let completed = readCompletion();

function saveCompletion() {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    feedback.textContent += " Alteração disponível nesta sessão.";
  }
}

function state(item) {
  if (completed.has(item.id)) return "done";
  if (item.days < 0) return "late";
  if (item.days <= 30) return "soon";
  return "future";
}

function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

function dateFor(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatDate.format(date);
}

function tag(name, label, className) {
  const node = document.createElement(name);
  node.textContent = label;
  if (className) node.className = className;
  return node;
}

function row(item) {
  const itemState = state(item);
  const tr = document.createElement("tr");
  const header = document.createElement("td");
  header.append(tag("span", item.title, "item-title"), tag("span", kindLabels[item.kind] + " " + item.id, "item-meta"));
  const statusCell = document.createElement("td");
  statusCell.append(tag("span", statusLabels[itemState], "status " + itemState));
  const actions = document.createElement("td");

  if (item.kind === "condition") {
    const button = tag("button", itemState === "done" ? "Reabrir" : "Concluir", "action");
    button.type = "button";
    button.dataset.id = item.id;
    button.setAttribute("aria-label", button.textContent + ": " + item.title);
    actions.append(button);
  } else {
    actions.append(tag("span", "—", "dash"));
  }

  tr.append(header, tag("td", item.site), tag("td", dateFor(item.days), "date"), statusCell, actions);
  return tr;
}

function render() {
  const query = normalize(search.value.trim());
  const visible = seed.filter(item =>
    (!kind.value || item.kind === kind.value) &&
    (!status.value || state(item) === status.value) &&
    normalize([item.id, item.title, item.site].join(" ")).includes(query)
  ).sort((a, b) => a.days - b.days);

  records.replaceChildren(...visible.map(row));
  document.querySelector("#empty").hidden = visible.length > 0;
  document.querySelector("#result-count").textContent = visible.length + (visible.length === 1 ? " registro" : " registros");
  document.querySelector("#active-total").textContent = seed.filter(item => item.kind === "license" && item.days >= 0).length;
  document.querySelector("#soon-total").textContent = seed.filter(item => state(item) === "soon").length;
  document.querySelector("#late-total").textContent = seed.filter(item => item.kind === "condition" && state(item) === "late").length;
  document.querySelector("#done-total").textContent = completed.size;
  reset.disabled = completed.size === initial.length && initial.every(id => completed.has(id));
}

document.querySelector("#filters").addEventListener("submit", event => event.preventDefault());
search.addEventListener("input", render);
kind.addEventListener("change", render);
status.addEventListener("change", render);

records.addEventListener("click", event => {
  const button = event.target.closest("button[data-id]");
  if (!button) return;
  const id = button.dataset.id;
  const wasDone = completed.delete(id);
  if (!wasDone) completed.add(id);
  feedback.textContent = wasDone ? "Condicionante reaberta." : "Condicionante concluída.";
  saveCompletion();
  render();
  (records.querySelector('[data-id="' + id + '"]') || status).focus();
});

reset.addEventListener("click", () => {
  completed = new Set(initial);
  feedback.textContent = "Exemplo restaurado.";
  saveCompletion();
  render();
  search.focus();
});

render();
