import React from 'react';
import { institutionsData } from '../data/institutionsData';

const InstitutionsDirectory = () => {
  return (
    <div className="min-vh-100 bg-light">
      <div className="bg-primary text-white py-4">
        <div className="container">
          <h1 className="h3 mb-0">Higher Learning Institutions in Lesotho</h1>
          <p className="mb-0">Discover and apply to accredited institutions</p>
        </div>
      </div>

      <div className="container py-5">
        <div className="row">
          {institutionsData.map((institution) => (
            <div key={institution.id} className="col-lg-6 mb-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-header bg-dark text-white py-4">
                  <h5 className="card-title mb-1">{institution.name}</h5>
                  <p className="card-text mb-0">{institution.type}</p>
                </div>
                
                <div className="card-body">
                  <p><strong>Location:</strong> {institution.location}</p>
                  <p><strong>Contact:</strong> {institution.phone}</p>
                  <p className="card-text">{institution.description}</p>
                </div>
                
                <div className="card-footer bg-white">
                  <button className="btn btn-primary w-100">
                    View Institution Profile
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InstitutionsDirectory;