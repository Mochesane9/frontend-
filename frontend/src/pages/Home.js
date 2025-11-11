import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="min-vh-100 bg-light" style={styles.homeContainer}>
      {/* Hero Section */}
      <div style={styles.heroSection}>
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <h1 style={styles.heroTitle}>
                Career Guidance & Employment Platform
              </h1>
              <p style={styles.heroSubtitle}>
                Connecting Basotho students with higher education opportunities and career pathways. 
                Discover institutions, apply for courses, and launch your professional journey in Lesotho's growing economy.
              </p>
              <div style={styles.heroButtons}>
                <Link to="/register" style={styles.primaryButton}>Get Started Today</Link>
                <Link to="/login" style={styles.secondaryButton}>Existing User Login</Link>
              </div>
            </div>
            <div className="col-lg-6 text-center">
              <div style={styles.heroFeatureCard}>
                <h5 style={styles.cardTitle}>Comprehensive Career Platform</h5>
                <p style={styles.cardText}>Designed specifically for Basotho students and employers to bridge the gap between education and employment</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div style={styles.statsSection}>
        <div className="container">
          <div className="row text-center">
            <div className="col-md-3">
              <div style={styles.statItem}>
                <h3 style={styles.statNumber}>50+</h3>
                <p style={styles.statText}>Partner Institutions</p>
              </div>
            </div>
            <div className="col-md-3">
              <div style={styles.statItem}>
                <h3 style={styles.statNumber}>1000+</h3>
                <p style={styles.statText}>Active Students</p>
              </div>
            </div>
            <div className="col-md-3">
              <div style={styles.statItem}>
                <h3 style={styles.statNumber}>200+</h3>
                <p style={styles.statText}>Career Opportunities</p>
              </div>
            </div>
            <div className="col-md-3">
              <div style={styles.statItem}>
                <h3 style={styles.statNumber}>95%</h3>
                <p style={styles.statText}>Success Rate</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div style={styles.featuresSection}>
        <div className="container">
          <div className="row text-center mb-5">
            <div className="col-12">
              <h2 style={styles.sectionTitle}>How It Works</h2>
              <p style={styles.sectionSubtitle}>Three simple steps to your future career success</p>
            </div>
          </div>
          <div className="row">
            <div className="col-md-4 text-center mb-4">
              <div style={styles.featureCard}>
                <div style={styles.featureNumber}>1</div>
                <h5 style={styles.featureTitle}>Discover Institutions</h5>
                <p style={styles.featureText}>
                  Explore higher learning institutions across Lesotho and their comprehensive course offerings. 
                  Compare programs, admission requirements, and campus facilities to make informed decisions.
                </p>
              </div>
            </div>
            <div className="col-md-4 text-center mb-4">
              <div style={styles.featureCard}>
                <div style={styles.featureNumber}>2</div>
                <h5 style={styles.featureTitle}>Apply for Courses</h5>
                <p style={styles.featureText}>
                  Submit applications to your preferred courses with all required documents in one platform. 
                  Track your application status and receive timely updates throughout the admission process.
                </p>
              </div>
            </div>
            <div className="col-md-4 text-center mb-4">
              <div style={styles.featureCard}>
                <div style={styles.featureNumber}>3</div>
                <h5 style={styles.featureTitle}>Career Placement</h5>
                <p style={styles.featureText}>
                  Connect with leading employers and discover job opportunities that match your qualifications. 
                  Access career counseling and professional development resources for long-term success.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div style={styles.ctaSection}>
        <div className="container">
          <div className="row">
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={styles.footer}>
        <div className="container">
          <div style={styles.footerMain}>
            <div style={styles.footerContent}>
            </div>
          </div>
          
          <div style={styles.footerBottom}>
            <div style={styles.footerBottomContent}>
              <p style={styles.copyright}>&copy; 2025 Career Guidance Lesotho. All rights reserved.</p>
             
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const styles = {
  homeContainer: {
    fontFamily: "'Arial', sans-serif",
  },
  
  // Hero Section Styles
  heroSection: {
    background: 'navy',
    color: 'white',
    padding: '80px 0',
  },
  heroTitle: {
    fontSize: '3rem',
    fontWeight: 'bold',
    marginBottom: '1.5rem',
    lineHeight: '1.2',
  },
  heroSubtitle: {
    fontSize: '1.2rem',
    marginBottom: '2rem',
    lineHeight: '1.6',
    opacity: '0.9',
  },
  heroButtons: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
  },
  primaryButton: {
    background: 'white',
    color: 'navy',
    padding: '12px 30px',
    textDecoration: 'none',
    borderRadius: '5px',
    fontWeight: '600',
    border: '2px solid white',
    transition: 'all 0.3s ease',
    display: 'inline-block',
  },
  secondaryButton: {
    background: 'transparent',
    color: 'white',
    padding: '12px 30px',
    textDecoration: 'none',
    borderRadius: '5px',
    fontWeight: '600',
    border: '2px solid white',
    transition: 'all 0.3s ease',
    display: 'inline-block',
  },
  heroFeatureCard: {
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '10px',
    padding: '2rem',
    border: '1px solid rgba(255, 255, 255, 0.2)',
  },
  
  // Stats Section Styles
  statsSection: {
    padding: '60px 0',
    background: '#f8f9fa',
  },
  statItem: {
    padding: '1rem',
  },
  statNumber: {
    color: 'navy',
    fontSize: '2.5rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
  },
  statText: {
    color: '#666',
    fontSize: '1.1rem',
    margin: '0',
  },
  
  // Features Section Styles
  featuresSection: {
    padding: '80px 0',
    background: 'white',
  },
  sectionTitle: {
    color: 'navy',
    fontSize: '2.5rem',
    fontWeight: 'bold',
    marginBottom: '1rem',
  },
  sectionSubtitle: {
    color: '#666',
    fontSize: '1.2rem',
  },
  featureCard: {
    background: 'white',
    border: '1px solid #e0e0e0',
    borderRadius: '10px',
    padding: '2rem',
    height: '100%',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    transition: 'transform 0.3s ease',
  },
  featureNumber: {
    background: 'navy',
    color: 'white',
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem',
    fontSize: '1.5rem',
    fontWeight: 'bold',
  },
  featureTitle: {
    color: 'navy',
    fontSize: '1.5rem',
    fontWeight: '600',
    marginBottom: '1rem',
  },
  featureText: {
    color: '#666',
    lineHeight: '1.6',
  },
  
  // CTA Section Styles
  ctaSection: {
    background: 'navy',
    color: 'white',
    padding: '80px 0',
    textAlign: 'center',
  },
  ctaTitle: {
    fontSize: '2.5rem',
    fontWeight: 'bold',
    marginBottom: '1rem',
  },
  ctaText: {
    fontSize: '1.2rem',
    marginBottom: '2rem',
    opacity: '0.9',
  },
  ctaButton: {
    background: 'white',
    color: 'navy',
    padding: '15px 40px',
    textDecoration: 'none',
    borderRadius: '5px',
    fontWeight: '600',
    fontSize: '1.1rem',
    border: '2px solid white',
    transition: 'all 0.3s ease',
    display: 'inline-block',
  },
  
  // Footer Styles - Made much thicker
  footer: {
    background: 'navy',
    color: 'white',
    padding: '0.10px 0 0 0', // Greatly increased top padding to make footer much thicker
  },

  footerContent: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerSection: {
    textAlign: 'center',
  },
  footerHeading: {
    fontSize: '2rem',
    fontWeight: 'bold',
    marginBottom: '1rem',
    color: 'white',
  },
  footerBottom: {
    borderTop: '1px solid rgba(255, 255, 255, 0.3)',
    padding: '4px 0', // Doubled the padding to make bottom section much thicker
    background: 'rgba(0, 0, 0, 0.2)',
  },
  footerBottomContent: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
  },
 

  footerBottomLink: {
    color: 'white',
    textDecoration: 'none',
    opacity: '0.8',
    transition: 'opacity 0.3s ease',
    fontSize: '1rem',
  },
  
  // Card Styles
  cardTitle: {
    color: 'white',
    fontSize: '1.3rem',
    fontWeight: '600',
    marginBottom: '1rem',
  },
  cardText: {
    color: 'white',
    opacity: '0.9',
    lineHeight: '1.6',
    margin: '0',
  },
};

// Add hover effects
const addHoverEffects = `
  .primary-button:hover {
    background: transparent;
    color: white;
  }
  .secondary-button:hover {
    background: white;
    color: navy;
  }
  .feature-card:hover {
    transform: translateY(-5px);
  }
  .footer-link:hover, .footer-bottom-link:hover {
    opacity: 1;
  }
  .cta-button:hover {
    background: transparent;
    color: white;
  }
`;

// Inject hover styles
const styleSheet = document.styleSheets[0];
if (styleSheet) {
  const rules = addHoverEffects.split('}');
  rules.forEach(rule => {
    if (rule.trim()) {
      styleSheet.insertRule(rule + '}', styleSheet.cssRules.length);
    }
  });
}

export default Home;