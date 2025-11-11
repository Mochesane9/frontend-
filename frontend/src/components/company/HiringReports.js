import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';

const HiringReports = () => {
  const [reports, setReports] = useState({});
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });
  const [reportType, setReportType] = useState('overview');

  useEffect(() => {
    generateReports();
  }, []);

  const validateDateRange = () => {
    const errors = {};
    
    if (dateRange.startDate && dateRange.endDate) {
      const start = new Date(dateRange.startDate);
      const end = new Date(dateRange.endDate);
      
      if (start > end) {
        errors.dateRange = 'Start date cannot be after end date';
      }
      
      if (end > new Date()) {
        errors.dateRange = 'End date cannot be in the future';
      }
    }
    
    return errors;
  };

  const generateReports = async () => {
    setLoading(true);
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const companyId = currentUser?.uid;

      if (!companyId) {
        throw new Error('Company not authenticated');
      }

      const dateErrors = validateDateRange();
      if (Object.keys(dateErrors).length > 0) {
        alert(dateErrors.dateRange);
        return;
      }

      // Get company jobs with date filtering
      let jobsQuery = query(
        collection(db, 'jobPostings'), 
        where('companyId', '==', companyId),
        orderBy('createdAt', 'desc')
      );

      const jobsSnapshot = await getDocs(jobsQuery);
      let jobsData = jobsSnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date()
      }));

      // Apply date range filter if specified
      if (dateRange.startDate && dateRange.endDate) {
        const startDate = new Date(dateRange.startDate);
        const endDate = new Date(dateRange.endDate);
        endDate.setHours(23, 59, 59, 999);

        jobsData = jobsData.filter(job => {
          const jobDate = job.createdAt;
          return jobDate >= startDate && jobDate <= endDate;
        });
      }

      // Get all applications for company jobs
      const jobIds = jobsData.map(job => job.id);
      let allApplications = [];

      if (jobIds.length > 0) {
        const applicationsQuery = query(
          collection(db, 'applications'), 
          where('jobId', 'in', jobIds)
        );
        const applicationsSnapshot = await getDocs(applicationsQuery);
        allApplications = applicationsSnapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data(),
          appliedAt: doc.data().appliedAt?.toDate?.() || new Date()
        }));
      }

      // Calculate comprehensive reports
      const totalJobs = jobsData.length;
      const activeJobs = jobsData.filter(job => job.status === 'active').length;
      const closedJobs = jobsData.filter(job => job.status === 'closed').length;
      const totalApplicants = allApplications.length;
      
      const statusBreakdown = {
        pending: allApplications.filter(app => app.status === 'pending').length,
        reviewed: allApplications.filter(app => app.status === 'reviewed').length,
        interview: allApplications.filter(app => app.status === 'interview').length,
        hired: allApplications.filter(app => app.status === 'hired').length,
        rejected: allApplications.filter(app => app.status === 'rejected').length
      };

      const hireRate = totalApplicants > 0 ? (statusBreakdown.hired / totalApplicants * 100).toFixed(1) : 0;
      const interviewRate = totalApplicants > 0 ? (statusBreakdown.interview / totalApplicants * 100).toFixed(1) : 0;

      // Top performing jobs
      const jobPerformance = jobsData.map(job => {
        const jobApplications = allApplications.filter(app => app.jobId === job.id);
        const hiredCount = jobApplications.filter(app => app.status === 'hired').length;
        const jobHireRate = jobApplications.length > 0 ? 
          (hiredCount / jobApplications.length * 100).toFixed(1) : 0;

        return {
          title: job.title,
          department: job.department || 'Not specified',
          applicants: jobApplications.length,
          hired: hiredCount,
          interview: jobApplications.filter(app => app.status === 'interview').length,
          hireRate: jobHireRate,
          status: job.status
        };
      }).sort((a, b) => b.applicants - a.applicants);

      // Monthly application trends
      const monthlyTrends = calculateMonthlyTrends(allApplications);
      
      // Department-wise analysis
      const departmentAnalysis = calculateDepartmentAnalysis(jobPerformance);

      // Candidate quality metrics
      const candidateQuality = {
        highGPA: allApplications.filter(app => app.candidateGPA >= 3.5).length,
        withExperience: allApplications.filter(app => app.candidateExperience > 0).length,
        hasCertificates: allApplications.filter(app => app.candidateCertificates?.length > 0).length
      };

      setReports({
        totalJobs,
        activeJobs,
        closedJobs,
        totalApplicants,
        statusBreakdown,
        hireRate,
        interviewRate,
        jobPerformance: jobPerformance.slice(0, 10),
        monthlyTrends,
        departmentAnalysis,
        candidateQuality,
        generatedAt: new Date().toLocaleString(),
        dateRange: dateRange.startDate && dateRange.endDate ? 
          `${new Date(dateRange.startDate).toLocaleDateString()} - ${new Date(dateRange.endDate).toLocaleDateString()}` : 
          'All Time'
      });

    } catch (error) {
      console.error('Error generating reports:', error);
      alert('Error generating reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateMonthlyTrends = (applications) => {
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      last6Months.push({
        month: date.toLocaleString('default', { month: 'short' }),
        year: date.getFullYear(),
        applications: 0
      });
    }

    applications.forEach(app => {
      const appDate = app.appliedAt;
      const monthYear = appDate.toLocaleString('default', { month: 'short' }) + ' ' + appDate.getFullYear();
      
      const monthData = last6Months.find(m => 
        `${m.month} ${m.year}` === monthYear
      );
      
      if (monthData) {
        monthData.applications++;
      }
    });

    return last6Months;
  };

  const calculateDepartmentAnalysis = (jobPerformance) => {
    const departments = {};
    
    jobPerformance.forEach(job => {
      const dept = job.department;
      if (!departments[dept]) {
        departments[dept] = {
          totalJobs: 0,
          totalApplicants: 0,
          totalHired: 0
        };
      }
      
      departments[dept].totalJobs++;
      departments[dept].totalApplicants += job.applicants;
      departments[dept].totalHired += job.hired;
    });

    return Object.entries(departments).map(([dept, data]) => ({
      department: dept,
      ...data,
      hireRate: data.totalApplicants > 0 ? ((data.totalHired / data.totalApplicants) * 100).toFixed(1) : 0
    })).sort((a, b) => b.totalApplicants - a.totalApplicants);
  };

  const exportToCSV = () => {
    if (!reports.totalJobs && !reports.totalApplicants) {
      alert('No data available to export');
      return;
    }

    const csvContent = [
      ['Hiring Analytics Report', '', '', ''],
      ['Report Period', reports.dateRange, '', ''],
      ['Generated On', reports.generatedAt, '', ''],
      ['', '', '', ''],
      ['SUMMARY METRICS', 'Value', '', ''],
      ['Total Jobs Posted', reports.totalJobs, '', ''],
      ['Active Jobs', reports.activeJobs, '', ''],
      ['Closed Jobs', reports.closedJobs, '', ''],
      ['Total Applicants', reports.totalApplicants, '', ''],
      ['Overall Hire Rate', `${reports.hireRate}%`, '', ''],
      ['Interview Conversion Rate', `${reports.interviewRate}%`, '', ''],
      ['', '', '', ''],
      ['APPLICATION STATUS BREAKDOWN', 'Count', 'Percentage', ''],
      ['Pending Review', reports.statusBreakdown?.pending, `${reports.totalApplicants ? ((reports.statusBreakdown?.pending / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Under Review', reports.statusBreakdown?.reviewed, `${reports.totalApplicants ? ((reports.statusBreakdown?.reviewed / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Interview Stage', reports.statusBreakdown?.interview, `${reports.totalApplicants ? ((reports.statusBreakdown?.interview / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Hired', reports.statusBreakdown?.hired, `${reports.totalApplicants ? ((reports.statusBreakdown?.hired / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Rejected', reports.statusBreakdown?.rejected, `${reports.totalApplicants ? ((reports.statusBreakdown?.rejected / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['', '', '', ''],
      ['TOP PERFORMING JOBS', 'Department', 'Applicants', 'Hired', 'Hire Rate'],
      ...(reports.jobPerformance?.map(job => [job.title, job.department, job.applicants, job.hired, `${job.hireRate}%`]) || [['No data available', '', '', '', '']]),
      ['', '', '', '', ''],
      ['DEPARTMENT ANALYSIS', 'Jobs', 'Applicants', 'Hired', 'Hire Rate'],
      ...(reports.departmentAnalysis?.map(dept => [dept.department, dept.totalJobs, dept.totalApplicants, dept.totalHired, `${dept.hireRate}%`]) || [['No data available', '', '', '', '']]),
      ['', '', '', '', ''],
      ['CANDIDATE QUALITY METRICS', 'Count', 'Percentage', ''],
      ['Candidates with GPA ≥ 3.5', reports.candidateQuality?.highGPA, `${reports.totalApplicants ? ((reports.candidateQuality?.highGPA / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Candidates with Experience', reports.candidateQuality?.withExperience, `${reports.totalApplicants ? ((reports.candidateQuality?.withExperience / reports.totalApplicants) * 100).toFixed(1) : 0}%`, ''],
      ['Candidates with Certificates', reports.candidateQuality?.hasCertificates, `${reports.totalApplicants ? ((reports.candidateQuality?.hasCertificates / reports.totalApplicants) * 100).toFixed(1) : 0}%`, '']
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hiring-analytics-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetDateFilter = () => {
    setDateRange({ startDate: '', endDate: '' });
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary mb-3"></div>
          <p>Generating comprehensive hiring reports...</p>
          <small className="text-muted">This may take a few moments</small>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-1">Hiring Analytics & Reports</h5>
            <small className="text-muted">
              Generated on: {reports.generatedAt} | Period: {reports.dateRange}
            </small>
          </div>
          <button className="btn btn-outline-primary" onClick={exportToCSV} disabled={!reports.totalJobs}>
            Export Full Report
          </button>
        </div>
        
        {/* Report Controls */}
        <div className="row mt-3">
          <div className="col-md-3">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-control"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-control"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
            />
          </div>
          <div className="col-md-4 d-flex align-items-end">
            <div className="d-flex gap-2 w-100">
              <button className="btn btn-primary flex-fill" onClick={generateReports}>
                Generate Report
              </button>
              <button className="btn btn-outline-secondary" onClick={resetDateFilter}>
                Clear Dates
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card-body">
        {!reports.totalJobs ? (
          <div className="text-center py-5 text-muted">
            <h6>No hiring data available</h6>
            <p>Start by posting jobs and receiving applications to generate reports.</p>
          </div>
        ) : (
          <>
            {/* Summary Stats */}
            <div className="row mb-4">
              <div className="col-md-2 mb-3">
                <div className="card bg-primary text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.totalJobs || 0}</h4>
                    <small>Total Jobs</small>
                  </div>
                </div>
              </div>
              <div className="col-md-2 mb-3">
                <div className="card bg-success text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.activeJobs || 0}</h4>
                    <small>Active Jobs</small>
                  </div>
                </div>
              </div>
              <div className="col-md-2 mb-3">
                <div className="card bg-info text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.totalApplicants || 0}</h4>
                    <small>Applicants</small>
                  </div>
                </div>
              </div>
              <div className="col-md-2 mb-3">
                <div className="card bg-warning text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.hireRate || 0}%</h4>
                    <small>Hire Rate</small>
                  </div>
                </div>
              </div>
              <div className="col-md-2 mb-3">
                <div className="card bg-secondary text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.interviewRate || 0}%</h4>
                    <small>Interview Rate</small>
                  </div>
                </div>
              </div>
              <div className="col-md-2 mb-3">
                <div className="card bg-dark text-white">
                  <div className="card-body text-center p-3">
                    <h4>{reports.closedJobs || 0}</h4>
                    <small>Closed Jobs</small>
                  </div>
                </div>
              </div>
            </div>

            {/* Application Trends */}
            <div className="row mb-4">
              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header bg-white">
                    <h6 className="mb-0">Application Trends (Last 6 Months)</h6>
                  </div>
                  <div className="card-body">
                    {reports.monthlyTrends?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-sm">
                          <thead>
                            <tr>
                              <th>Month</th>
                              <th>Applications</th>
                              <th>Trend</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reports.monthlyTrends.map((month, index) => (
                              <tr key={index}>
                                <td>{month.month} {month.year}</td>
                                <td>{month.applications}</td>
                                <td>
                                  {index > 0 && (
                                    <span className={`badge ${
                                      month.applications > reports.monthlyTrends[index-1].applications ? 'bg-success' :
                                      month.applications < reports.monthlyTrends[index-1].applications ? 'bg-danger' : 'bg-secondary'
                                    }`}>
                                      {month.applications > reports.monthlyTrends[index-1].applications ? '↑' :
                                       month.applications < reports.monthlyTrends[index-1].applications ? '↓' : '→'}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-muted mb-0">No trend data available</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header bg-white">
                    <h6 className="mb-0">Application Status Breakdown</h6>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Status</th>
                            <th>Count</th>
                            <th>Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Pending Review</td>
                            <td>{reports.statusBreakdown?.pending || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.statusBreakdown?.pending / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>Under Review</td>
                            <td>{reports.statusBreakdown?.reviewed || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.statusBreakdown?.reviewed / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>Interview Stage</td>
                            <td>{reports.statusBreakdown?.interview || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.statusBreakdown?.interview / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>Hired</td>
                            <td>{reports.statusBreakdown?.hired || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.statusBreakdown?.hired / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>Rejected</td>
                            <td>{reports.statusBreakdown?.rejected || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.statusBreakdown?.rejected / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Performing Jobs */}
            <div className="row mb-4">
              <div className="col-12">
                <div className="card">
                  <div className="card-header bg-white">
                    <h6 className="mb-0">Top Performing Jobs</h6>
                  </div>
                  <div className="card-body">
                    {reports.jobPerformance?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover">
                          <thead>
                            <tr>
                              <th>Job Title</th>
                              <th>Department</th>
                              <th>Applicants</th>
                              <th>Interviews</th>
                              <th>Hired</th>
                              <th>Hire Rate</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reports.jobPerformance.map((job, index) => (
                              <tr key={index}>
                                <td className="fw-bold">{job.title}</td>
                                <td>{job.department}</td>
                                <td>{job.applicants}</td>
                                <td>{job.interview}</td>
                                <td>
                                  <span className="fw-bold text-success">{job.hired}</span>
                                </td>
                                <td>
                                  <span className={`badge ${
                                    job.hireRate >= 50 ? 'bg-success' :
                                    job.hireRate >= 25 ? 'bg-warning' : 'bg-danger'
                                  }`}>
                                    {job.hireRate}%
                                  </span>
                                </td>
                                <td>
                                  <span className={`badge ${
                                    job.status === 'active' ? 'bg-success' : 'bg-secondary'
                                  }`}>
                                    {job.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-muted">No job performance data available</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Department Analysis & Candidate Quality */}
            <div className="row">
              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header bg-white">
                    <h6 className="mb-0">Department Analysis</h6>
                  </div>
                  <div className="card-body">
                    {reports.departmentAnalysis?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-sm">
                          <thead>
                            <tr>
                              <th>Department</th>
                              <th>Jobs</th>
                              <th>Applicants</th>
                              <th>Hire Rate</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reports.departmentAnalysis.map((dept, index) => (
                              <tr key={index}>
                                <td>{dept.department}</td>
                                <td>{dept.totalJobs}</td>
                                <td>{dept.totalApplicants}</td>
                                <td>
                                  <span className={`badge ${
                                    dept.hireRate >= 50 ? 'bg-success' :
                                    dept.hireRate >= 25 ? 'bg-warning' : 'bg-danger'
                                  }`}>
                                    {dept.hireRate}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-muted mb-0">No department data available</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header bg-white">
                    <h6 className="mb-0">Candidate Quality Metrics</h6>
                  </div>
                  <div className="card-body">
                    <div className="table-responsive">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>Metric</th>
                            <th>Count</th>
                            <th>Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>High GPA (≥ 3.5)</td>
                            <td>{reports.candidateQuality?.highGPA || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.candidateQuality?.highGPA / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>With Experience</td>
                            <td>{reports.candidateQuality?.withExperience || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.candidateQuality?.withExperience / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                          <tr>
                            <td>With Certificates</td>
                            <td>{reports.candidateQuality?.hasCertificates || 0}</td>
                            <td>{reports.totalApplicants ? ((reports.candidateQuality?.hasCertificates / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex gap-2 mt-4">
              <button className="btn btn-primary" onClick={generateReports}>
                Refresh Reports
              </button>
              <button className="btn btn-outline-success" onClick={exportToCSV}>
                Download CSV Report
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default HiringReports;