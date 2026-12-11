let adminPassword = "";

document.getElementById("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pass = document.getElementById("admin-pass").value;
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: pass }),
  });

  if (res.ok) {
    adminPassword = pass;
    document.getElementById("vista-login").style.display = "none";
    document.getElementById("vista-panel").style.display = "block";
    cargarDatosAdmin();
    setInterval(cargarDatosAdmin, 5000);
  } else {
    document.getElementById("login-error").textContent = "Contraseña incorrecta (por defecto: admin123)";
  }
});

function cambiarTab(tab) {
  document.getElementById("sec-pedidos").style.display = tab === "pedidos" ? "block" : "none";
  document.getElementById("sec-menu").style.display = tab === "menu" ? "block" : "none";
  document.getElementById("tab-pedidos").classList.toggle("active", tab === "pedidos");
  document.getElementById("tab-menu").classList.toggle("active", tab === "menu");
}

async function cargarDatosAdmin() {
  if (!adminPassword) return;
  const [resPed, resProd] = await Promise.all([
    fetch("/api/pedidos"),
    fetch("/api/productos"),
  ]);
  const pedidos = await resPed.json();
  const productos = await resProd.json();

  renderPedidos(pedidos);
  renderProductosAdmin(productos);
}

function renderPedidos(pedidos) {
  const grid = document.getElementById("grid-pedidos");
  if (!pedidos.length) {
    grid.innerHTML = "<p>No hay pedidos todavía.</p>";
    return;
  }

  grid.innerHTML = pedidos
    .map((ped) => {
      let items = [];
      try { items = JSON.parse(ped.items_json); } catch {}
      const listaHtml = items
        .map((i) => `<li>${i.cantidad}x ${i.nombre} ($${(i.precio * i.cantidad).toFixed(2)})</li>`)
        .join("");

      return `
        <div class="card">
          <div>
            <div class="card-top">
              <small style="color:#6b5e55; font-weight:bold;">ORDEN #${ped.id}</small>
              <span class="estado-badge estado-${ped.estado}">${ped.estado}</span>
            </div>
            <h3>${ped.cliente_nombre}</h3>
            <p style="color:#92400e; font-weight:bold;">${ped.tipo_entrega}</p>
            <ul style="margin:0.8rem 0; padding-left:1.2rem; font-size:0.85rem;">
              ${listaHtml}
            </ul>
          </div>
          <div>
            <div class="card-bottom">
              <span>Total</span>
              <span class="precio">$${Number(ped.total).toFixed(2)}</span>
            </div>
            <div class="estado-btns">
              <button style="background:#dbeafe; color:#1e40af;" onclick="cambiarEstado(${ped.id}, 'Preparando')">Preparar</button>
              <button style="background:#dcfce7; color:#166534;" onclick="cambiarEstado(${ped.id}, 'Listo')">Listo</button>
              <button style="background:#f3f4f6; color:#374151;" onclick="cambiarEstado(${ped.id}, 'Entregado')">Entregado</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

async function cambiarEstado(id, estado) {
  await fetch(`/api/pedidos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ estado, password: adminPassword }),
  });
  cargarDatosAdmin();
}

function renderProductosAdmin(productos) {
  const lista = document.getElementById("lista-admin-productos");
  lista.innerHTML = productos
    .map(
      (p) => `
      <div class="card" style="flex-direction:row; align-items:center;">
        <div style="display:flex; align-items:center; gap:12px;">
          <span style="font-size:2rem;">${p.imagen}</span>
          <div>
            <h4 style="margin:0;">${p.nombre}</h4>
            <small style="color:#6b5e55;">${p.categoria} • $${Number(p.precio).toFixed(2)}</small>
          </div>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button onclick="toggleDisponible(${p.id}, ${p.disponible})"
            style="padding:0.4rem 0.7rem; border:none; border-radius:8px; font-weight:bold; cursor:pointer; font-size:0.75rem;
            background:${p.disponible ? "#dcfce7" : "#fee2e2"}; color:${p.disponible ? "#166534" : "#991b1b"};">
            ${p.disponible ? "Disponible" : "Agotado"}
          </button>
          <button onclick="eliminarProducto(${p.id})"
            style="padding:0.4rem 0.6rem; border:none; border-radius:8px; background:#f3f4f6; cursor:pointer;">
            🗑️
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

document.getElementById("form-nuevo-prod").addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = {
    nombre: document.getElementById("prod-nombre").value,
    descripcion: document.getElementById("prod-desc").value,
    precio: document.getElementById("prod-precio").value,
    categoria: document.getElementById("prod-cat").value,
    imagen: document.getElementById("prod-img").value,
    password: adminPassword,
  };

  await fetch("/api/productos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  e.target.reset();
  document.getElementById("prod-img").value = "☕";
  cargarDatosAdmin();
});

async function toggleDisponible(id, actual) {
  await fetch(`/api/productos/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ disponible: actual === 0, password: adminPassword }),
  });
  cargarDatosAdmin();
}

async function eliminarProducto(id) {
  if (!confirm("¿Eliminar este producto?")) return;
  await fetch(`/api/productos/${id}?password=${encodeURIComponent(adminPassword)}`, {
    method: "DELETE",
  });
  cargarDatosAdmin();
}
