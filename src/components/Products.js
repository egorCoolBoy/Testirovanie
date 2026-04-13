import React, { useState } from 'react';
import ProductsList from './ProductsList';
import ProductForm from './ProductForm';
import ProductDetail from './ProductDetail';
import './Products.css';

const Products = () => {
  const [view, setView] = useState('list'); // 'list', 'create', 'edit', 'view'
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleShowList = () => {
    setView('list');
    setSelectedProductId(null);
  };

  const handleShowCreate = () => {
    setView('create');
    setSelectedProductId(null);
  };

  const handleEdit = (id) => {
    setSelectedProductId(id);
    setView('edit');
  };

  const handleView = (id) => {
    setSelectedProductId(id);
    setView('view');
  };

  const handleFormSuccess = () => {
    handleShowList();
    setRefreshKey((prev) => prev + 1);
  };

  const handleFormCancel = () => {
    handleShowList();
  };

  const handleDeleteSuccess = () => {
    setRefreshKey((prev) => prev + 1);
  };

  return (
    <div className="products-container">
      {(view === 'list' || view === 'view') && (
        <div className="button-bar">
          <button className="btn-primary" onClick={handleShowCreate}>
            ➕ Создать новый продукт
          </button>
        </div>
      )}

      {view === 'create' && (
        <ProductForm onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
      )}

      {view === 'edit' && (
        <ProductForm
          productId={selectedProductId}
          onSuccess={handleFormSuccess}
          onCancel={handleFormCancel}
        />
      )}

      {view === 'list' && (
        <ProductsList
          key={refreshKey}
          onEdit={handleEdit}
          onView={handleView}
          onDeleteSuccess={handleDeleteSuccess}
        />
      )}

      {view === 'view' && (
        <ProductDetail productId={selectedProductId} onClose={handleShowList} />
      )}
    </div>
  );
};

export default Products;
