import React, { useState, useEffect } from 'react';
import productService from '../services/productService';
import './ProductDetail.css';

const ProductDetail = ({ productId, onClose }) => {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const flagsMap = {
    1: 'Веган',
    2: 'Без глютена',
    4: 'Без сахара',
  };

  const categoryMap = [
    'Замороженный',
    'Мясной',
    'Овощи',
    'Зелень',
    'Специи',
    'Крупы',
    'Консервы',
    'Жидкость',
    'Сладости',
  ];

  const cookingMap = [
    'Готовый к употреблению',
    'Полуфабрикат',
    'Требует приготовления',
  ];

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await productService.getProductById(productId);
        setProduct(data);
      } catch (err) {
        setError('Ошибка при загрузке продукта');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  const getFlags = (flagValue) => {
    // Обработка строковых флагов от бэкенда
    if (!flagValue || flagValue === 'None' || flagValue === null) {
      return '-';
    }
    
    // Если это строка вида "Веган" или "Веган, Без глютена"
    if (typeof flagValue === 'string' && flagValue !== '') {
      return flagValue.replaceAll('Без_глютена', 'Без глютена').replaceAll('Без_сахара', 'Без сахара');
    }
    
    // Обработка числовых флагов (битовая маска)
    let numValue = 0;
    if (typeof flagValue === 'string') {
      numValue = parseInt(flagValue, 10) || 0;
    } else if (typeof flagValue === 'number') {
      numValue = flagValue;
    }
    
    if (numValue === 0) {
      return '-';
    }
    
    const flagList = [];
    for (const [bit, name] of Object.entries(flagsMap)) {
      const bitValue = parseInt(bit, 10);
      if ((numValue & bitValue) === bitValue) {
        flagList.push(name);
      }
    }
    return flagList.length > 0 ? flagList.join(', ') : '-';
  };

  const getCategory = (categoryValue) => {
    if (typeof categoryValue === 'number') {
      return categoryMap[categoryValue] || '-';
    }

    const numericValue = parseInt(categoryValue, 10);
    if (!Number.isNaN(numericValue)) {
      return categoryMap[numericValue] || '-';
    }

    return categoryValue || '-';
  };

  const getCooking = (cookingValue) => {
    if (typeof cookingValue === 'number') {
      return cookingMap[cookingValue] || '-';
    }

    const numericValue = parseInt(cookingValue, 10);
    if (!Number.isNaN(numericValue)) {
      return cookingMap[numericValue] || '-';
    }

    if (cookingValue === 'Готовый_к_употреблению') {
      return 'Готовый к употреблению';
    }
    if (cookingValue === 'Требует_приготовления') {
      return 'Требует приготовления';
    }
    if (cookingValue === 'Полуфабрикат') {
      return 'Полуфабрикат';
    }

    return cookingValue || '-';
  };

  const formatDateTime = (value) => {
    if (!value) {
      return '-';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleString('ru-RU');
  };

  if (loading) {
    return <div className="loading">Загрузка...</div>;
  }

  if (error) {
    return (
      <div className="product-detail">
        <div className="error-message">{error}</div>
        <button onClick={onClose} className="btn-close">
          Закрыть
        </button>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail">
        <div className="error-message">Продукт не найден</div>
        <button onClick={onClose} className="btn-close">
          Закрыть
        </button>
      </div>
    );
  }

  return (
    <div className="product-detail">
      <button onClick={onClose} className="btn-close-x">
        ✕
      </button>

      <h2>{product.name}</h2>

      {product.photos && product.photos.length > 0 && (
        <div className="photos-section">
          <h3>Фото</h3>
          <div className="photos-grid">
            {product.photos.map((photo, index) => (
              <img key={index} src={photo} alt={`${product.name} - фото ${index + 1}`} />
            ))}
          </div>
        </div>
      )}

      <div className="detail-grid">
        <div className="detail-row">
          <span className="label">Калорийность:</span>
          <span className="value">{product.calories} ккал</span>
        </div>

        <div className="detail-row">
          <span className="label">Описание продукта:</span>
          <span className="value">
            {product.description || product.Description || product.composition || product.Composition || '-'}
          </span>
        </div>

        <div className="detail-row">
          <span className="label">Белки:</span>
          <span className="value">{product.proteins} г (на 100г)</span>
        </div>

        <div className="detail-row">
          <span className="label">Жиры:</span>
          <span className="value">{product.fats} г (на 100г)</span>
        </div>

        <div className="detail-row">
          <span className="label">Углеводы:</span>
          <span className="value">{product.carbs} г (на 100г)</span>
        </div>

        <div className="pfc-sum">
          БЖУ на 100г: <strong>{product.proteins + product.fats + product.carbs} г</strong>
        </div>

        <div className="detail-row">
          <span className="label">Категория:</span>
          <span className="value">{getCategory(product.category)}</span>
        </div>

        <div className="detail-row">
          <span className="label">Готовка:</span>
          <span className="value">{getCooking(product.cooking)}</span>
        </div>

        <div className="detail-row">
          <span className="label">Флаги:</span>
          <span className="value">{getFlags(product.flags)}</span>
        </div>

        <div className="detail-row">
          <span className="label">Дата создания:</span>
          <span className="value">{formatDateTime(product.createdAt)}</span>
        </div>

        <div className="detail-row">
          <span className="label">Дата обновления:</span>
          <span className="value">{formatDateTime(product.updatedAt)}</span>
        </div>
      </div>

      <button onClick={onClose} className="btn-close">
        Закрыть
      </button>
    </div>
  );
};

export default ProductDetail;
