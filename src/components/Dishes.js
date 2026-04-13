import React, { useState } from 'react';
import DishesList from './DishesList';
import DishForm from './DishForm';
import DishDetail from './DishDetail';
import './Dishes.css';

export default function Dishes() {
  const [view, setView] = useState('list'); // 'list', 'create', 'edit', 'view'
  const [selectedDishId, setSelectedDishId] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleShowList = () => {
    setView('list');
    setSelectedDishId(null);
  };

  const handleCreate = () => {
    setView('create');
    setSelectedDishId(null);
  };

  const handleEdit = (id) => {
    setSelectedDishId(id);
    setView('edit');
  };

  const handleView = (id) => {
    setSelectedDishId(id);
    setView('view');
  };

  const handleFormSuccess = () => {
    setRefreshTrigger((prev) => prev + 1);
    handleShowList();
  };

  return (
    <div className="dishes-container">
      {view === 'list' && (
        <>
          <div className="dishes-header">
            <h1>Управление блюдами</h1>
            <button onClick={handleCreate} className="btn-create">
              ➕ Создать блюдо
            </button>
          </div>
          <DishesList
            onEdit={handleEdit}
            onView={handleView}
            refreshTrigger={refreshTrigger}
            onRefreshed={handleShowList}
          />
        </>
      )}

      {view === 'create' && (
        <div className="dishes-form-view">
          <div className="form-header">
            <button className="btn-back" onClick={handleShowList}>
              ← Назад
            </button>
            <h2>Создание нового блюда</h2>
          </div>
          <DishForm onSuccess={handleFormSuccess} onCancel={handleShowList} />
        </div>
      )}

      {view === 'edit' && (
        <div className="dishes-form-view">
          <div className="form-header">
            <button className="btn-back" onClick={handleShowList}>
              ← Назад
            </button>
            <h2>Редактирование блюда</h2>
          </div>
          <DishForm
            dishId={selectedDishId}
            onSuccess={handleFormSuccess}
            onCancel={handleShowList}
          />
        </div>
      )}

      {view === 'view' && (
        <div className="dishes-detail-view">
          <div className="detail-header">
            <button className="btn-back" onClick={handleShowList}>
              ← Назад
            </button>
            <div className="detail-buttons">
              <button
                className="btn-edit"
                onClick={() => handleEdit(selectedDishId)}
              >
                ✏️ Редактировать
              </button>
            </div>
          </div>
          <DishDetail dishId={selectedDishId} onDeleted={handleShowList} />
        </div>
      )}
    </div>
  );
}
