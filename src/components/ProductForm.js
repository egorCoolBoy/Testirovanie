import React, { useState, useEffect } from 'react';
import productService from '../services/productService';
import './ProductForm.css';

const ProductCategories = [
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

const CookingOptions = [
  'Готовый_к_употреблению',
  'Полуфабрикат',
  'Требует_приготовления',
];

const ProductForm = ({ productId, onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    photos: [],
    calories: 0,
    proteins: 0,
    fats: 0,
    carbs: 0,
    description: null,
    category: 'Овощи',
    cooking: 'Готовый_к_употреблению',
    flags: 0,
  });

  const [photoInput, setPhotoInput] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);

  // Флаги для чекбоксов
  const flagsMap = {
    0: { name: 'Веган', bit: 1 },
    1: { name: 'Без глютена', bit: 2 },
    2: { name: 'Без сахара', bit: 4 },
  };

  useEffect(() => {
    if (productId) {
      setIsEdit(true);
      loadProduct(productId);
    }
  }, [productId]);

  const convertFlagsToNumber = (flagsValue) => {
    // Если флаги уже число - возвращаем как есть
    if (typeof flagsValue === 'number') {
      return flagsValue;
    }
    
    // Если это строка "None" или пусто - возвращаем 0
    if (!flagsValue || flagsValue === 'None') {
      return 0;
    }
    
    // Если это строка вида "Веган" или "Веган, Без глютена"
    if (typeof flagsValue === 'string') {
      const numericMask = parseInt(flagsValue, 10);
      if (!Number.isNaN(numericMask)) {
        return numericMask;
      }

      let flagsMask = 0;

      const normalizedValue = flagsValue.toLowerCase();

      if (normalizedValue.includes('веган') || normalizedValue.includes('vegan')) {
        flagsMask |= 1;
      }
      if (
        normalizedValue.includes('без глютена') ||
        normalizedValue.includes('без_глютена') ||
        normalizedValue.includes('glutenfree')
      ) {
        flagsMask |= 2;
      }
      if (
        normalizedValue.includes('без сахара') ||
        normalizedValue.includes('без_сахара') ||
        normalizedValue.includes('sugarfree')
      ) {
        flagsMask |= 4;
      }

      return flagsMask;
    }
    
    return 0;
  };

  const loadProduct = async (id) => {
    try {
      setLoading(true);
      const product = await productService.getProductById(id);
      // Преобразуем флаги из строки в числовую маску
      const convertedProduct = {
        name: product.name || '',
        photos: Array.isArray(product.photos) ? product.photos : [],
        calories: Number(product.calories) || 0,
        proteins: Number(product.proteins) || 0,
        fats: Number(product.fats) || 0,
        carbs: Number(product.carbs) || 0,
        description:
          product.description ?? product.Description ?? product.composition ?? product.Composition ?? null,
        category:
          typeof product.category === 'number'
            ? ProductCategories[product.category] || 'Овощи'
            : product.category || 'Овощи',
        cooking:
          typeof product.cooking === 'number'
            ? CookingOptions[product.cooking] || 'Готовый_к_употреблению'
            : product.cooking || 'Готовый_к_употреблению',
        flags: convertFlagsToNumber(product.flags),
      };

      setFormData(convertedProduct);
    } catch (error) {
      setErrors({ general: 'Ошибка при загрузке продукта' });
    } finally {
      setLoading(false);
    }
  };

  const convertNumberToFlags = (flagsMask) => {
    const flagList = [];
    if (flagsMask & 1) {
      flagList.push('Веган');
    }
    if (flagsMask & 2) {
      flagList.push('Без_глютена');
    }
    if (flagsMask & 4) {
      flagList.push('Без_сахара');
    }
    return flagList.length > 0 ? flagList.join(', ') : 'None';
  };

  const validateForm = () => {
    const newErrors = {};
    const normalizedName = formData.name.trim();

    if (!normalizedName) {
      newErrors.name = 'Название обязательно';
    } else if (normalizedName.length < 2) {
      newErrors.name = 'Название должно содержать минимум 2 символа';
    }

    if (formData.calories < 0) {
      newErrors.calories = 'Калорийность не может быть отрицательной';
    }

    if (formData.proteins < 0) {
      newErrors.proteins = 'Белки не могут быть отрицательными';
    }

    if (formData.fats < 0) {
      newErrors.fats = 'Жиры не могут быть отрицательными';
    }

    if (formData.carbs < 0) {
      newErrors.carbs = 'Углеводы не могут быть отрицательными';
    }

    const pfc = formData.proteins + formData.fats + formData.carbs;
    if (pfc > 100) {
      newErrors.pfc = `БЖУ не может превышать 100г (текущая сумма: ${pfc}г)`;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    let nextValue;

    if (type === 'number') {
      nextValue = parseFloat(value) || 0;
    } else if (name === 'description') {
      nextValue = value.trim() ? value : null;
    } else {
      nextValue = value;
    }

    setFormData({
      ...formData,
      [name]: nextValue,
    });
  };

  const handleFlagChange = (bitValue) => {
    const currentFlags = formData.flags;
    const newFlags = currentFlags & bitValue ? currentFlags ^ bitValue : currentFlags | bitValue;
    setFormData({ ...formData, flags: newFlags });
  };

  const isFlagSet = (bitValue) => {
    return (formData.flags & bitValue) !== 0;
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

  const handleAddPhoto = () => {
    const photoUrl = photoInput.trim();

    if (!photoUrl) {
      alert('Введите URL фотографии');
      return;
    }

    if (formData.photos.length >= 5) {
      alert('Максимум 5 фотографий');
      return;
    }

    if (formData.photos.includes(photoUrl)) {
      alert('Эта фотография уже добавлена');
      return;
    }

    setFormData({
      ...formData,
      photos: [...formData.photos, photoUrl],
    });
    setPhotoInput('');
  };

  const handleRemovePhoto = (index) => {
    setFormData({
      ...formData,
      photos: formData.photos.filter((_, i) => i !== index),
    });
  };

  const handlePhotoKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddPhoto();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      const dataToSend = {
        id: isEdit ? Number(productId) : 0,
        name: formData.name.trim(),
        photos: Array.isArray(formData.photos) ? formData.photos : [],
        calories: Number(formData.calories),
        proteins: Number(formData.proteins),
        fats: Number(formData.fats),
        carbs: Number(formData.carbs),
        composition: formData.description?.trim() || null,
        category: formData.category,
        cooking: formData.cooking,
        flags: convertNumberToFlags(formData.flags),
      };
      
      if (isEdit) {
        await productService.updateProduct(productId, dataToSend);
        alert('Продукт успешно обновлен');
      } else {
        await productService.createProduct(dataToSend);
        alert('Продукт успешно создан');
      }
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      setErrors({
        general: error.response?.data?.message || 'Ошибка при сохранении продукта',
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEdit) {
    return <div>Загрузка...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="product-form">
      <h2>{isEdit ? 'Редактирование продукта' : 'Создание нового продукта'}</h2>

      {errors.general && <div className="error-message">{errors.general}</div>}

      <div className="form-group">
        <label htmlFor="name">Название *</label>
        <input
          id="name"
          type="text"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          minLength={2}
          placeholder="Введите название продукта"
        />
        {errors.name && <span className="error-text">{errors.name}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="calories">Калорийность (ккал) *</label>
        <input
          id="calories"
          type="number"
          name="calories"
          value={formData.calories}
          onChange={handleInputChange}
          min="0"
          step="any"
        />
        {errors.calories && <span className="error-text">{errors.calories}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="proteins">Белки (г) на 100г *</label>
          <input
            id="proteins"
            type="number"
            name="proteins"
            value={formData.proteins}
            onChange={handleInputChange}
            min="0"
            max="100"
            step="any"
          />
          {errors.proteins && <span className="error-text">{errors.proteins}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="fats">Жиры (г) на 100г *</label>
          <input
            id="fats"
            type="number"
            name="fats"
            value={formData.fats}
            onChange={handleInputChange}
            min="0"
            max="100"
            step="any"
          />
          {errors.fats && <span className="error-text">{errors.fats}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="carbs">Углеводы (г) на 100г *</label>
          <input
            id="carbs"
            type="number"
            name="carbs"
            value={formData.carbs}
            onChange={handleInputChange}
            min="0"
            max="100"
            step="any"
          />
          {errors.carbs && <span className="error-text">{errors.carbs}</span>}
        </div>
      </div>

      {errors.pfc && <div className="error-message">{errors.pfc}</div>}

      <div className="form-group">
        <label>Фотографии (максимум 5)</label>
        <div className="photos-input-group">
          <input
            type="text"
            value={photoInput}
            onChange={(e) => setPhotoInput(e.target.value)}
            onKeyPress={handlePhotoKeyPress}
            placeholder="Введите URL фотографии и нажмите Enter или кнопку"
            className="photo-url-input"
          />
          <button
            type="button"
            onClick={handleAddPhoto}
            className="btn-add-photo"
            disabled={formData.photos.length >= 5}
          >
            + Добавить фото
          </button>
        </div>

        {formData.photos.length > 0 && (
          <div className="photos-list">
            <p className="photos-count">
              Добавлено фотографий: {formData.photos.length}/5
            </p>
            <div className="photos-preview">
              {formData.photos.map((photo, index) => (
                <div key={index} className="photo-item">
                  <img src={photo} alt={`фото ${index + 1}`} />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(index)}
                    className="btn-remove-photo"
                    title="Удалить фотографию"
                  >
                    ✕
                  </button>
                  <div className="photo-url">{photo}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="description">Описание продукта</label>
        <textarea
          id="description"
          name="description"
          value={formData.description || ''}
          onChange={handleInputChange}
          placeholder="Краткое описание продукта"
        />
      </div>

      <div className="form-group">
        <label htmlFor="category">Категория *</label>
        <select name="category" value={formData.category} onChange={handleInputChange}>
          {ProductCategories.map((categoryName) => (
            <option key={categoryName} value={categoryName}>
              {categoryName}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="cooking">Необходимость готовки *</label>
        <select name="cooking" value={formData.cooking} onChange={handleInputChange}>
          <option value="Готовый_к_употреблению">Готовый к употреблению</option>
          <option value="Полуфабрикат">Полуфабрикат</option>
          <option value="Требует_приготовления">Требует приготовления</option>
        </select>
      </div>

      {isEdit && (
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="createdAt">Дата создания</label>
            <input id="createdAt" type="text" value={formatDateTime(formData.createdAt)} readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="updatedAt">Дата обновления</label>
            <input id="updatedAt" type="text" value={formatDateTime(formData.updatedAt)} readOnly />
          </div>
          <div className="form-group" />
        </div>
      )}

      <div className="form-group">
        <label>Флаги</label>
        <div className="flags-container">
          {Object.values(flagsMap).map((flag) => (
            <label key={flag.bit} className="checkbox-label">
              <input
                type="checkbox"
                checked={isFlagSet(flag.bit)}
                onChange={() => handleFlagChange(flag.bit)}
              />
              {flag.name}
            </label>
          ))}
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" disabled={loading}>
          {loading ? 'Сохранение...' : isEdit ? 'Обновить' : 'Создать'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={loading}>
            Отмена
          </button>
        )}
      </div>
    </form>
  );
};

export default ProductForm;
