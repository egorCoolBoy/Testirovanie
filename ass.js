import React, { useEffect, useState } from "react";

const API = "http://localhost:5000/api";

function App() {
  const [page, setPage] = useState("products");

  return (
    <div className="p-6">
      <div className="flex gap-4 mb-6">
        <button onClick={() => setPage("products")}>Products</button>
        <button onClick={() => setPage("dishes")}>Dishes</button>
      </div>
      {page === "products" ? <Products /> : <Dishes />}
    </div>
  );
}

// ---------------- PRODUCTS ----------------
function Products() {
  const empty = {
    name: "",
    calories: 0,
    proteins: 0,
    fats: 0,
    carbs: 0,
    category: "Овощи",
    cooking: "Готовый_к_употреблению",
    flags: "None",
    composition: "",
    photos: "",
  };

  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    const res = await fetch(`${API}/products`);
    setList(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    const payload = {
      ...form,
      photos: form.photos ? form.photos.split(",") : null,
    };

    if (editingId) {
      await fetch(`${API}/products/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch(`${API}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    setForm(empty);
    setEditingId(null);
    load();
  };

  const edit = (p) => {
    setEditingId(p.id);
    setForm({ ...p, photos: p.photos?.join(",") || "" });
  };

  const remove = async (id) => {
    await fetch(`${API}/products/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h2 className="text-xl mb-4">Products</h2>

      <div className="grid grid-cols-2 gap-2 mb-6">
        {Object.keys(empty).map((k) => (
          <input
            key={k}
            placeholder={k}
            value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            className="border p-2"
          />
        ))}
        <button onClick={save} className="bg-blue-500 text-white p-2">
          {editingId ? "Update" : "Create"}
        </button>
      </div>

      <ul>
        {list.map((p) => (
          <li key={p.id} className="border p-2 mb-2">
            {p.name}
            <div className="flex gap-2 mt-2">
              <button onClick={() => edit(p)}>Edit</button>
              <button onClick={() => remove(p.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------- DISHES ----------------
function Dishes() {
  const empty = {
    name: "",
    calories: 0,
    proteins: 0,
    fats: 0,
    carbs: 0,
    portionSize: 1,
    category: "Второе",
    flags: "None",
    composition: "", // format: productId:qty,productId:qty
  };

  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    const res = await fetch(`${API}/dishes`);
    setList(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const parseComposition = () => {
    return form.composition.split(",").map((x) => {
      const [productId, quantity] = x.split(":");
      return {
        product: { id: Number(productId) },
        quantity: Number(quantity),
      };
    });
  };

  const save = async () => {
    const payload = {
      ...form,
      composition: parseComposition(),
    };

    if (editingId) {
      await fetch(`${API}/dishes/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch(`${API}/dishes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    setForm(empty);
    setEditingId(null);
    load();
  };

  const edit = (d) => {
    setEditingId(d.id);
    setForm({
      ...d,
      composition: d.composition
        .map((c) => `${c.product.id}:${c.quantity}`)
        .join(","),
    });
  };

  const remove = async (id) => {
    await fetch(`${API}/dishes/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h2 className="text-xl mb-4">Dishes</h2>

      <div className="grid grid-cols-2 gap-2 mb-6">
        {Object.keys(empty).map((k) => (
          <input
            key={k}
            placeholder={k}
            value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            className="border p-2"
          />
        ))}
        <button onClick={save} className="bg-green-500 text-white p-2">
          {editingId ? "Update" : "Create"}
        </button>
      </div>

      <ul>
        {list.map((d) => (
          <li key={d.id} className="border p-2 mb-2">
            {d.name}
            <div className="flex gap-2 mt-2">
              <button onClick={() => edit(d)}>Edit</button>
              <button onClick={() => remove(d.id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
