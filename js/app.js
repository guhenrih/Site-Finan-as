/* js/app.js - versão final com CRUD completo para cartões (adicionar/editar/excluir despesas) */

/* =======================
   Storage e dados iniciais
   ======================= */
const KEY_RECEITAS = "fin_receitas_v1";
const KEY_DESPESAS = "fin_despesas_v1";
const KEY_CARTOES = "fin_cartoes_v1";
const KEY_THEME = "fin_theme_v1";

let receitas = JSON.parse(localStorage.getItem(KEY_RECEITAS)) || [];
let despesas = JSON.parse(localStorage.getItem(KEY_DESPESAS)) || [];
let cartoes = JSON.parse(localStorage.getItem(KEY_CARTOES)) || [];

function salvarTudo(){
  localStorage.setItem(KEY_RECEITAS, JSON.stringify(receitas));
  localStorage.setItem(KEY_DESPESAS, JSON.stringify(despesas));
  localStorage.setItem(KEY_CARTOES, JSON.stringify(cartoes));
}

/* =======================
   Utilitários
   ======================= */
function uid(){
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

function getDataValida(idCampo){
  const el = document.getElementById(idCampo);
  if(!el) return new Date().toISOString();
  const val = (el.value || "").trim();
  if(val !== "") {
    const dt = new Date(val + "T00:00:00");
    if (!isNaN(dt.getTime())) return dt.toISOString();
    return new Date().toISOString();
  }
  return new Date().toISOString();
}

function formatarDataISO(iso){
  try{
    if(!iso) return "-";
    const d = new Date(iso);
    if(isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("pt-BR");
  } catch(e){
    return "-";
  }
}

function currency(v){
  if (v === null || v === undefined || isNaN(Number(v))) return "R$ 0.00";
  return "R$ " + Number(v).toFixed(2);
}

function escapeHtml(text){
  if(!text) return "";
  return String(text).replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]) });
}

/* =======================
   Tema (persistente)
   ======================= */
const body = document.body;
const savedTheme = localStorage.getItem(KEY_THEME);
if(savedTheme === "light") body.classList.add("light"); else body.classList.remove("light");

const darkToggle = document.getElementById("darkToggle");
if(darkToggle){
  darkToggle.addEventListener("click", () => {
    body.classList.toggle("light");
    const mode = body.classList.contains("light") ? "light" : "dark";
    localStorage.setItem(KEY_THEME, mode);
    darkToggle.textContent = mode === "light" ? "☀️" : "🌙";
  });
  darkToggle.textContent = body.classList.contains("light") ? "☀️" : "🌙";
}

/* Reset localStorage button */
const resetBtn = document.getElementById("resetBtn");
if(resetBtn){
  resetBtn.addEventListener("click", () => {
    if(confirm("Apagar todos os dados salvos? (receitas, despesas, cartões)")) {
      localStorage.removeItem(KEY_RECEITAS);
      localStorage.removeItem(KEY_DESPESAS);
      localStorage.removeItem(KEY_CARTOES);
      receitas = []; despesas = []; cartoes = [];
      location.reload();
    }
  });
}

/* =======================
   SPA - carregamento de páginas
   ======================= */
const conteudo = document.getElementById("conteudo");
document.querySelectorAll(".aba-btn").forEach(btn=>{
  btn.addEventListener("click", ()=>{
    document.querySelectorAll(".aba-btn").forEach(b=>b.classList.remove("active"));
    btn.classList.add("active");
    carregarPagina(btn.dataset.page);
  });
});

function carregarPagina(page){
  fetch(`pages/${page}.html`)
    .then(r => r.ok ? r.text() : Promise.reject(r.statusText))
    .then(html => {
      conteudo.innerHTML = html;
      initPage(page);
    })
    .catch(err => {
      conteudo.innerHTML = `<div class="card">Erro ao carregar: ${err}</div>`;
    });
}

// inicial
carregarPagina("inicio");

/* =======================
   Limpeza e estilização de inputs
   ======================= */
function limparCamposDaPagina(){
  const root = document.getElementById("conteudo");
  if(!root) return;
  root.querySelectorAll("input, select, textarea").forEach(el=>{
    if(el.type === "date") el.value = "";
    else el.value = "";
    // garante classe padrão para estilos (modo escuro)
    el.classList.add("input");
  });
}

/* =======================
   Inicializadores por página
   ======================= */
function initPage(page){
  limparCamposDaPagina();
  if(page === "inicio") atualizarResumo();
  if(page === "receitas"){ bindReceitas(); listarReceitas(); }
  if(page === "despesas"){ bindDespesas(); listarDespesasGerais(); listarCartoes(); }
  if(page === "grafico"){ gerarGrafico(); }
  if(page === "extrato"){ bindExtrato(); }
}

/* =======================
   RECEITAS - CRUD
   ======================= */
let receitaEditId = null;

function bindReceitas(){
  const btn = document.getElementById("receitaBtn");
  if(btn){
    btn.onclick = () => { if(receitaEditId) salvarEdicaoReceita(); else addReceita(); };
  }
  const cancel = document.getElementById("receitaCancelEdit");
  if(cancel) cancel.onclick = cancelarEdicaoReceita;
}

function addReceita(){
  const nomeEl = document.getElementById("receitaNome");
  const valorEl = document.getElementById("receitaValor");
  const categoriaEl = document.getElementById("receitaCategoria");

  const nome = nomeEl ? nomeEl.value.trim() : "";
  const valor = valorEl ? parseFloat(valorEl.value) : NaN;
  const categoria = categoriaEl ? categoriaEl.value : "outros";
  const data = getDataValida("receitaData");

  if(!nome){ alert("Informe a descrição da receita."); return; }
  if(isNaN(valor) || valor <= 0){ alert("Informe um valor válido."); return; }

  receitas.push({ id: uid(), nome, valor: Number(valor.toFixed(2)), categoria, data });
  salvarTudo();
  listarReceitas();
  atualizarResumo();

  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  const dataEl = document.getElementById("receitaData");
  if(dataEl) dataEl.value = "";
}

function listarReceitas(){
  const ul = document.getElementById("listaReceitas");
  if(!ul) return;
  ul.innerHTML = "";
  if(receitas.length === 0){
    ul.innerHTML = "<li class='muted'>Nenhuma receita cadastrada.</li>";
    return;
  }
  receitas.slice().reverse().forEach(r => {
    const li = document.createElement("li");
    li.className = "card";
    li.style.marginBottom="8px";
    li.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong>${escapeHtml(r.nome)}</strong>
          <div style="font-size:13px;color:var(--muted)">${formatarDataISO(r.data)} • ${escapeHtml(r.categoria)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700">${currency(r.valor)}</div>
          <div class="action-group" style="margin-top:8px">
            <button class="action-edit" data-id="${r.id}" data-type="receita">Editar</button>
            <button class="action-del" data-id="${r.id}" data-type="receita">Excluir</button>
          </div>
        </div>
      </div>
    `;
    ul.appendChild(li);
  });

  ul.querySelectorAll(".action-edit").forEach(b => b.onclick = (e) => iniciarEdicaoReceita(e.currentTarget.dataset.id));
  ul.querySelectorAll(".action-del").forEach(b => b.onclick = (e) => excluirReceita(e.currentTarget.dataset.id));
}

function iniciarEdicaoReceita(id){
  const item = receitas.find(r=>r.id === id);
  if(!item) return;
  receitaEditId = id;
  const nomeEl = document.getElementById("receitaNome");
  const valorEl = document.getElementById("receitaValor");
  const categoriaEl = document.getElementById("receitaCategoria");
  const dataEl = document.getElementById("receitaData");

  if(nomeEl) nomeEl.value = item.nome;
  if(valorEl) valorEl.value = item.valor;
  if(categoriaEl) categoriaEl.value = item.categoria || "outros";
  if(dataEl) dataEl.value = new Date(item.data).toISOString().slice(0,10);

  const btn = document.getElementById("receitaBtn");
  const cancel = document.getElementById("receitaCancelEdit");
  if(btn) btn.textContent = "Salvar";
  if(cancel) cancel.style.display = "inline-block";
}

function salvarEdicaoReceita(){
  if(!receitaEditId) return;
  const nomeEl = document.getElementById("receitaNome");
  const valorEl = document.getElementById("receitaValor");
  const categoriaEl = document.getElementById("receitaCategoria");
  const data = getDataValida("receitaData");

  const nome = nomeEl ? nomeEl.value.trim() : "";
  const valor = valorEl ? parseFloat(valorEl.value) : NaN;
  const categoria = categoriaEl ? categoriaEl.value : "outros";

  if(!nome){ alert("Informe a descrição da receita."); return; }
  if(isNaN(valor) || valor <= 0){ alert("Informe um valor válido."); return; }

  const idx = receitas.findIndex(r=>r.id === receitaEditId);
  if(idx === -1) return;
  receitas[idx] = { ...receitas[idx], nome, valor: Number(valor.toFixed(2)), categoria, data };
  salvarTudo();

  receitaEditId = null;
  const btn = document.getElementById("receitaBtn");
  const cancel = document.getElementById("receitaCancelEdit");
  if(btn) btn.textContent = "Adicionar";
  if(cancel) cancel.style.display = "none";
  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  const dataEl = document.getElementById("receitaData");
  if(dataEl) dataEl.value = "";

  listarReceitas();
  atualizarResumo();
}

function cancelarEdicaoReceita(){
  receitaEditId = null;
  const btn = document.getElementById("receitaBtn");
  const cancel = document.getElementById("receitaCancelEdit");
  if(btn) btn.textContent = "Adicionar";
  if(cancel) cancel.style.display = "none";
  const nomeEl = document.getElementById("receitaNome");
  const valorEl = document.getElementById("receitaValor");
  const dataEl = document.getElementById("receitaData");
  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  if(dataEl) dataEl.value = "";
}

function excluirReceita(id){
  if(!confirm("Excluir essa receita?")) return;
  receitas = receitas.filter(r=>r.id !== id);
  salvarTudo();
  listarReceitas();
  atualizarResumo();
}

/* =======================
   DESPESAS GERAIS - CRUD
   ======================= */
let despesaEditId = null;

function bindDespesas(){
  const btn = document.getElementById("despesaBtn");
  if(btn) btn.onclick = () => { if(despesaEditId) salvarEdicaoDespesa(); else addDespesa(); };
  const cancel = document.getElementById("despesaCancelEdit");
  if(cancel) cancel.onclick = cancelarEdicaoDespesa;

  const addCartBtn = document.getElementById("addCartaoBtn");
  if(addCartBtn) addCartBtn.onclick = addCartaoHandler;
}

function addCartaoHandler(){
  const nomeEl = document.getElementById("cartaoNome");
  const nome = nomeEl ? nomeEl.value.trim() : "";
  if(!nome){ alert("Informe o nome do cartão."); return; }
  cartoes.push({ id: uid(), nome, despesas: [] });
  salvarTudo();
  if(nomeEl) nomeEl.value = "";
  listarCartoes();
}

function addDespesa(){
  const nomeEl = document.getElementById("despesaNome");
  const valorEl = document.getElementById("despesaValor");
  const categoriaEl = document.getElementById("despesaCategoria");

  const nome = nomeEl ? nomeEl.value.trim() : "";
  const valor = valorEl ? parseFloat(valorEl.value) : NaN;
  const categoria = categoriaEl ? categoriaEl.value : "geral";
  const data = getDataValida("despesaData");

  if(!nome){ alert("Informe a descrição da despesa."); return; }
  if(isNaN(valor) || valor <= 0){ alert("Informe um valor válido."); return; }

  despesas.push({ id: uid(), nome, valor: Number(valor.toFixed(2)), categoria, data });
  salvarTudo();
  listarDespesasGerais();
  atualizarResumo();

  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  const dataEl = document.getElementById("despesaData");
  if(dataEl) dataEl.value = "";
}

function listarDespesasGerais(){
  const ul = document.getElementById("listaDespesasGerais");
  if(!ul) return;
  ul.innerHTML = "";
  if(despesas.length === 0){
    ul.innerHTML = "<li class='muted'>Nenhuma despesa cadastrada.</li>";
    return;
  }

  despesas.slice().reverse().forEach(d => {
    const li = document.createElement("li");
    li.className = "card";
    li.style.marginBottom = "8px";
    li.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <strong>${escapeHtml(d.nome)}</strong>
          <div style="font-size:13px;color:var(--muted)">${formatarDataISO(d.data)} • ${escapeHtml(d.categoria)}</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700">${currency(d.valor)}</div>
          <div class="action-group" style="margin-top:8px">
            <button class="action-edit" data-id="${d.id}" data-type="despesa">Editar</button>
            <button class="action-del" data-id="${d.id}" data-type="despesa">Excluir</button>
          </div>
        </div>
      </div>
    `;
    ul.appendChild(li);
  });

  ul.querySelectorAll(".action-edit").forEach(b => b.onclick = (e) => iniciarEdicaoDespesa(e.currentTarget.dataset.id));
  ul.querySelectorAll(".action-del").forEach(b => b.onclick = (e) => excluirDespesa(e.currentTarget.dataset.id));
}

function iniciarEdicaoDespesa(id){
  const item = despesas.find(d=>d.id === id);
  if(!item) return;
  despesaEditId = id;
  const nomeEl = document.getElementById("despesaNome");
  const valorEl = document.getElementById("despesaValor");
  const categoriaEl = document.getElementById("despesaCategoria");
  const dataEl = document.getElementById("despesaData");

  if(nomeEl) nomeEl.value = item.nome;
  if(valorEl) valorEl.value = item.valor;
  if(categoriaEl) categoriaEl.value = item.categoria || "geral";
  if(dataEl) dataEl.value = new Date(item.data).toISOString().slice(0,10);

  const btn = document.getElementById("despesaBtn");
  const cancel = document.getElementById("despesaCancelEdit");
  if(btn) btn.textContent = "Salvar";
  if(cancel) cancel.style.display = "inline-block";
}

function salvarEdicaoDespesa(){
  if(!despesaEditId) return;
  const nomeEl = document.getElementById("despesaNome");
  const valorEl = document.getElementById("despesaValor");
  const categoriaEl = document.getElementById("despesaCategoria");
  const data = getDataValida("despesaData");

  const nome = nomeEl ? nomeEl.value.trim() : "";
  const valor = valorEl ? parseFloat(valorEl.value) : NaN;
  const categoria = categoriaEl ? categoriaEl.value : "geral";

  if(!nome){ alert("Informe a descrição da despesa."); return; }
  if(isNaN(valor) || valor <= 0){ alert("Informe um valor válido."); return; }

  const idx = despesas.findIndex(d=>d.id === despesaEditId);
  if(idx === -1) return;
  despesas[idx] = { ...despesas[idx], nome, valor: Number(valor.toFixed(2)), categoria, data };
  salvarTudo();

  despesaEditId = null;
  const btn = document.getElementById("despesaBtn");
  const cancel = document.getElementById("despesaCancelEdit");
  if(btn) btn.textContent = "Adicionar";
  if(cancel) cancel.style.display = "none";
  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  const dataEl = document.getElementById("despesaData");
  if(dataEl) dataEl.value = "";

  listarDespesasGerais();
  atualizarResumo();
}

function cancelarEdicaoDespesa(){
  despesaEditId = null;
  const btn = document.getElementById("despesaBtn");
  const cancel = document.getElementById("despesaCancelEdit");
  if(btn) btn.textContent = "Adicionar";
  if(cancel) cancel.style.display = "none";
  const nomeEl = document.getElementById("despesaNome");
  const valorEl = document.getElementById("despesaValor");
  const dataEl = document.getElementById("despesaData");
  if(nomeEl) nomeEl.value = "";
  if(valorEl) valorEl.value = "";
  if(dataEl) dataEl.value = "";
}

function excluirDespesa(id){
  if(!confirm("Excluir essa despesa?")) return;
  despesas = despesas.filter(d=>d.id !== id);
  salvarTudo();
  listarDespesasGerais();
  atualizarResumo();
}

/* =======================
   CARTÕES (adicionar cartão e despesas no cartão)
   ======================= */
/* estado de edição para despesas do cartão */
let editingCartExpense = null; // { cartId, expenseId, index }

function listarCartoes(){
  const box = document.getElementById("listaCartoes");
  if(!box) return;
  box.innerHTML = "";

  if(cartoes.length === 0){
    box.innerHTML = "<div class='muted'>Nenhum cartão cadastrado.</div>";
    return;
  }

  cartoes.forEach((c, i) => {
    const div = document.createElement("div");
    div.className = "card";
    div.style.marginBottom = "8px";

    div.innerHTML = `
      <strong>${escapeHtml(c.nome)}</strong>
      <div class="form-row" style="margin-top:8px;">
        <input class="input" id="cartDesc${i}" placeholder="Descrição (cartão)" />
        <input class="input" id="cartVal${i}" type="number" step="0.01" min="0.01" placeholder="Valor" />
        <input class="input" id="cartDate${i}" type="date" />
        <select class="input" id="cartCat${i}">
          <option value="geral">Geral</option>
          <option value="alimentacao">Alimentação</option>
          <option value="transporte">Transporte</option>
          <option value="lazer">Lazer</option>
        </select>
        <button class="btn" id="cartAddBtn${i}">Adicionar</button>
      </div>
      <ul id="listaCartao${i}" style="margin-top:8px"></ul>
    `;
    box.appendChild(div);

    // botão adicionar / salvar edição para este cartão (fechado sobre index)
    const addBtn = document.getElementById(`cartAddBtn${i}`);
    if(addBtn){
      addBtn.onclick = () => {
        const descEl = document.getElementById(`cartDesc${i}`);
        const valEl = document.getElementById(`cartVal${i}`);
        const dateEl = document.getElementById(`cartDate${i}`);
        const catEl = document.getElementById(`cartCat${i}`);

        const desc = descEl ? descEl.value.trim() : "";
        const valor = valEl ? parseFloat(valEl.value) : NaN;
        const categoria = catEl ? catEl.value : "geral";
        const data = (dateEl && dateEl.value) ? new Date(dateEl.value + "T00:00:00").toISOString() : new Date().toISOString();

        if(!desc){ alert("Informe a descrição da despesa do cartão."); return; }
        if(isNaN(valor) || valor <= 0){ alert("Informe um valor válido."); return; }

        // estamos em modo de edição?
        if(editingCartExpense && editingCartExpense.cartId === c.id){
          // editar
          const cartIndex = cartoes.findIndex(x => x.id === editingCartExpense.cartId);
          if(cartIndex === -1) return;
          const expenseIndex = cartoes[cartIndex].despesas.findIndex(d => d.id === editingCartExpense.expenseId);
          if(expenseIndex === -1) return;

          cartoes[cartIndex].despesas[expenseIndex] = {
            ...cartoes[cartIndex].despesas[expenseIndex],
            nome: desc,
            valor: Number(valor.toFixed(2)),
            categoria,
            data
          };

          // limpar estado
          editingCartExpense = null;
          addBtn.textContent = "Adicionar";
        } else {
          // adicionar novo
          cartoes[i].despesas = cartoes[i].despesas || [];
          cartoes[i].despesas.push({ id: uid(), nome: desc, valor: Number(valor.toFixed(2)), categoria, data });
        }

        salvarTudo();
        if(descEl) descEl.value = "";
        if(valEl) valEl.value = "";
        if(dateEl) dateEl.value = "";
        if(catEl) catEl.value = "geral";

        listarCartoes();
        atualizarResumo();
      };
    }

    // listar despesas do cartão
    const ul = document.getElementById(`listaCartao${i}`);
    if(ul){
      ul.innerHTML = "";
      (c.despesas || []).slice().reverse().forEach(d => {
        const li = document.createElement("li");
        li.style.marginBottom = "6px";
        li.className = "card";
        li.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <strong>${escapeHtml(d.nome)}</strong><br>
              <small style="color:var(--muted)">${formatarDataISO(d.data)} • ${escapeHtml(d.categoria)}</small>
            </div>
            <div style="text-align:right">
              <div>${currency(d.valor)}</div>
              <div style="margin-top:6px;display:flex;gap:6px;justify-content:flex-end;">
                <button class="editar-cartao btn-sm btn-editar btn-editar-cartao" data-cart="${c.id}" data-desp="${d.id}">Editar</button>
                <button class="excluir-cartao btn-sm btn-excluir btn-excluir-cartao" data-cart="${c.id}" data-desp="${d.id}">Excluir</button>
              </div>
            </div>
          </div>
        `;
        ul.appendChild(li);
      });

      // delegação: excluir e editar
      ul.querySelectorAll(".excluir-cartao").forEach(btn => {
        btn.onclick = (e) => {
          const cartId = e.currentTarget.dataset.cart;
          const despId = e.currentTarget.dataset.desp;
          excluirDespesaCartao(cartId, despId);
        };
      });
      ul.querySelectorAll(".editar-cartao").forEach(btn => {
        btn.onclick = (e) => {
          const cartId = e.currentTarget.dataset.cart;
          const despId = e.currentTarget.dataset.desp;
          iniciarEdicaoDespesaCartao(cartId, despId);
        };
      });
    }
  });
}

/* funções para editar/excluir despesas do cartão */
function excluirDespesaCartao(cartaoId, despesaId){
  if(!confirm("Excluir essa despesa do cartão?")) return;
  const idx = cartoes.findIndex(c => c.id === cartaoId);
  if(idx === -1) return;
  cartoes[idx].despesas = (cartoes[idx].despesas || []).filter(d => d.id !== despesaId);
  salvarTudo();
  listarCartoes();
  atualizarResumo();
}

function iniciarEdicaoDespesaCartao(cartaoId, despesaId){
  const cartIndex = cartoes.findIndex(c => c.id === cartaoId);
  if(cartIndex === -1) return;
  const despesa = (cartoes[cartIndex].despesas || []).find(d => d.id === despesaId);
  if(!despesa) return;

  const index = cartIndex; // index no DOM corresponde ao index no array
  const descEl = document.getElementById(`cartDesc${index}`);
  const valEl = document.getElementById(`cartVal${index}`);
  const dateEl = document.getElementById(`cartDate${index}`);
  const catEl = document.getElementById(`cartCat${index}`);
  const addBtn = document.getElementById(`cartAddBtn${index}`);

  if(descEl) descEl.value = despesa.nome;
  if(valEl) valEl.value = despesa.valor;
  if(dateEl) dateEl.value = new Date(despesa.data).toISOString().slice(0,10);
  if(catEl) catEl.value = despesa.categoria || "geral";

  // set state of editing
  editingCartExpense = { cartId: cartaoId, expenseId: despesaId };

  // change button text to save
  if(addBtn) addBtn.textContent = "Salvar edição";
}

/* =======================
   RESUMO e atualização visual
   ======================= */
function atualizarResumo(){
  const totalR = receitas.reduce((s,r)=>s + Number(r.valor), 0);
  const totalDG = despesas.reduce((s,d)=>s + Number(d.valor), 0);
  const totalCart = cartoes.flatMap(c => (c.despesas || [])).reduce((s,d)=>s + Number(d.valor), 0);
  const totalD = totalDG + totalCart;
  const saldo = totalR - totalD;

  const rEl = document.getElementById("totalReceitas");
  const dEl = document.getElementById("totalDespesas");
  const sEl = document.getElementById("saldo");

  if(rEl) rEl.textContent = currency(totalR);
  if(dEl) dEl.textContent = currency(totalD);
  if(sEl) sEl.textContent = currency(saldo);
}

/* =======================
   GRÁFICO (Chart.js)
   ======================= */
let grafico;
function gerarGrafico(){
  const ctx = document.getElementById("graficoGeral");
  if(!ctx) return;
  if(grafico) grafico.destroy();

  const totalR = receitas.reduce((s,r)=>s + Number(r.valor), 0);
  const totalD = despesas.reduce((s,d)=>s + Number(d.valor), 0) + cartoes.flatMap(c => (c.despesas || [])).reduce((s,d)=>s + Number(d.valor), 0);

  try{
    grafico = new Chart(ctx, {
      type: "pie",
      data: {
        labels: ["Receitas", "Despesas"],
        datasets: [{
          data: [totalR, totalD],
          backgroundColor: ['rgba(63,176,255,0.9)','rgba(255,99,132,0.9)']
        }]
      },
      options:{
        responsive:true,
        plugins:{legend:{position:'bottom'}}
      }
    });
  }catch(e){
    console.error("Erro ao gerar gráfico:", e);
  }
}

/* =======================
   EXTRATO e impressão
   ======================= */
function bindExtrato(){
  const btn = document.getElementById("gerarExtratoBtn");
  if(btn) btn.onclick = gerarExtrato;
  const imp = document.getElementById("imprimirExtrato");
  if(imp) imp.onclick = () => window.print();
}

function gerarExtrato(){
  const di = document.getElementById("dataInicio");
  const df = document.getElementById("dataFim");
  const ul = document.getElementById("listaExtrato");
  if(!ul) return;
  ul.innerHTML = "";

  // remover resumos antigos
  const parent = ul.parentNode;
  if(parent) parent.querySelectorAll(".extrato-resumo").forEach(n => n.remove());

  const inicio = di && di.value ? new Date(di.value + "T00:00:00") : new Date("1970-01-01");
  const fim = df && df.value ? new Date(df.value + "T23:59:59") : new Date("9999-12-31");

  const todas = [
    ...receitas.map(r => ({...r, tipo:"Receita"})),
    ...despesas.map(d => ({...d, tipo:"Despesa"})),
    ...cartoes.flatMap(c => (c.despesas || []).map(d => ({...d, tipo:`Cartão (${c.nome})`})))
  ];

  todas.sort((a,b)=> new Date(a.data) - new Date(b.data));

  let totalR = 0, totalD = 0;
  todas.forEach(item => {
    const dataItem = new Date(item.data);
    if(dataItem >= inicio && dataItem <= fim){
      const li = document.createElement("li");
      li.className = "card";
      li.style.marginBottom = "8px";
      li.innerHTML = `<div style="display:flex;justify-content:space-between">
        <div>
          <small style="color:var(--muted)">${formatarDataISO(item.data)}</small><br>
          <strong>${escapeHtml(item.nome)}</strong><br>
          <small style="color:var(--muted)">${escapeHtml(item.tipo)} • ${escapeHtml(item.categoria || "")}</small>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700">${currency(item.valor)}</div>
        </div>
      </div>`;
      ul.appendChild(li);
      if(item.tipo === "Receita") totalR += Number(item.valor);
      else totalD += Number(item.valor);
    }
  });

  const resumo = document.createElement("div");
  resumo.className = "card extrato-resumo";
  resumo.style.marginTop = "8px";
  resumo.innerHTML = `<strong>Resumo</strong>
    <div>Receitas: ${currency(totalR)}</div>
    <div>Despesas: ${currency(totalD)}</div>
    <div>Saldo: ${currency(totalR - totalD)}</div>`;
  if(ul.parentNode) ul.parentNode.insertBefore(resumo, ul.nextSibling);
}

/* =======================
   On load: garante classe padrão nos inputs dinamicos
   ======================= */
document.addEventListener("DOMContentLoaded", ()=> {
  document.querySelectorAll("#conteudo input, #conteudo select, #conteudo textarea").forEach(el=>{
    el.classList.add("input");
  });
});
