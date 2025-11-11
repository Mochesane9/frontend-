import React from 'react';

// Reusable Search Input Component
export const SearchInput = ({ value, onChange, placeholder = "Search...", className = "" }) => {
  return (
    <div className={`search-input ${className}`}>
      <div className="input-group">
        <span className="input-group-text">
          <i className="fas fa-search"></i>
        </span>
        <input
          type="text"
          className="form-control"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
};

// Reusable Filter Dropdown Component
export const FilterDropdown = ({ label, value, options, onChange, className = "" }) => {
  return (
    <div className={`filter-dropdown ${className}`}>
      <label className="form-label small fw-semibold text-muted mb-1">{label}</label>
      <select 
        className="form-select form-select-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

// Reusable Date Range Filter Component
export const DateRangeFilter = ({ startDate, endDate, onStartDateChange, onEndDateChange, className = "" }) => {
  return (
    <div className={`date-range-filter ${className}`}>
      <div className="row g-2">
        <div className="col">
          <label className="form-label small fw-semibold text-muted mb-1">From Date</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
          />
        </div>
        <div className="col">
          <label className="form-label small fw-semibold text-muted mb-1">To Date</label>
          <input
            type="date"
            className="form-control form-control-sm"
            value={endDate}
            onChange={(e) => onEndDateChange(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
};

// Reusable Multi-Select Filter Component
export const MultiSelectFilter = ({ label, options, selectedValues, onChange, className = "" }) => {
  const handleToggle = (value) => {
    const newSelected = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    onChange(newSelected);
  };

  return (
    <div className={`multi-select-filter ${className}`}>
      <label className="form-label small fw-semibold text-muted mb-2">{label}</label>
      <div className="filter-chips">
        {options.map(option => (
          <div key={option.value} className="form-check">
            <input
              className="form-check-input"
              type="checkbox"
              checked={selectedValues.includes(option.value)}
              onChange={() => handleToggle(option.value)}
              id={`filter-${option.value}`}
            />
            <label className="form-check-label small" htmlFor={`filter-${option.value}`}>
              {option.label}
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};

// Reusable Sort Component
export const SortDropdown = ({ value, options, onChange, className = "" }) => {
  return (
    <div className={`sort-dropdown ${className}`}>
      <label className="form-label small fw-semibold text-muted mb-1">Sort By</label>
      <select 
        className="form-select form-select-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

// Advanced Search Panel Component
export const AdvancedSearchPanel = ({ filters, onFiltersChange, searchFields, className = "" }) => {
  return (
    <div className={`advanced-search-panel card border-0 shadow-sm ${className}`}>
      <div className="card-header bg-white">
        <h6 className="mb-0">
          <i className="fas fa-filter me-2 text-primary"></i>
          Advanced Filters
        </h6>
      </div>
      <div className="card-body">
        <div className="row g-3">
          {searchFields.map(field => (
            <div key={field.key} className={`col-${field.colSize || 12}`}>
              {field.type === 'search' && (
                <SearchInput
                  value={filters[field.key] || ''}
                  onChange={(value) => onFiltersChange(field.key, value)}
                  placeholder={field.placeholder}
                />
              )}
              {field.type === 'select' && (
                <FilterDropdown
                  label={field.label}
                  value={filters[field.key] || ''}
                  options={field.options}
                  onChange={(value) => onFiltersChange(field.key, value)}
                />
              )}
              {field.type === 'multi-select' && (
                <MultiSelectFilter
                  label={field.label}
                  options={field.options}
                  selectedValues={filters[field.key] || []}
                  onChange={(value) => onFiltersChange(field.key, value)}
                />
              )}
              {field.type === 'date-range' && (
                <DateRangeFilter
                  startDate={filters.startDate || ''}
                  endDate={filters.endDate || ''}
                  onStartDateChange={(value) => onFiltersChange('startDate', value)}
                  onEndDateChange={(value) => onFiltersChange('endDate', value)}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default {
  SearchInput,
  FilterDropdown,
  DateRangeFilter,
  MultiSelectFilter,
  SortDropdown,
  AdvancedSearchPanel
};