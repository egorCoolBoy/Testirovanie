import React, { useState } from 'react';
import Products from './components/Products';
import Dishes from './components/Dishes';
import './App.css';

function App() {
  const [currentPage, setCurrentPage] = useState('products'); // 'products' or 'dishes'

  return (
    <div className="App">
      <nav className="app-nav">
        <div className="nav-container">
          <h1 className="app-title">🍽️ Кулинарная система</h1>
          <div className="nav-links">
            <button
              className={`nav-link ${currentPage === 'products' ? 'active' : ''}`}
              onClick={() => setCurrentPage('products')}
            >
              📦 Продукты
            </button>
            <button
              className={`nav-link ${currentPage === 'dishes' ? 'active' : ''}`}
              onClick={() => setCurrentPage('dishes')}
            >
              🍲 Блюда
            </button>
          </div>
        </div>
      </nav>

      <main className="app-main">
        {currentPage === 'products' && <Products />}
        {currentPage === 'dishes' && <Dishes />}
      </main>
    </div>
  );
}

export default App;