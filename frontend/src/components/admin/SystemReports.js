import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

const SystemReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState('overview');
  const [dateRange, setDateRange] = useState('all');

  useEffect(() => {
    loadReportsData();
  }, [selectedReport, dateRange]);

  const loadReportsData = async () => {
    try {
      setLoading(true);
      
      // Load all data for reports
      const [studentsSnapshot, institutionsSnapshot, companiesSnapshot, applicationsSnapshot] = await Promise.all([
        getDocs(collection(db, 'students')),
        getDocs(collection(db, 'institutions')),
        getDocs(collection(db, 'companies')),
        getDocs(collection(db, 'activities'))
      ]);

      const studentsData = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const companiesData = companiesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const activitiesData = applicationsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Generate reports based on selected type
      let generatedReports = [];
      
      switch (selectedReport) {
        case 'overview':
          generatedReports = generateOverviewReport(studentsData, institutionsData, companiesData, activitiesData);
          break;
        case 'users':
          generatedReports = generateUsersReport(studentsData, institutionsData, companiesData);
          break;
        case 'applications':
          generatedReports = generateApplicationsReport(studentsData);
          break;
        case 'activities':
          generatedReports = generateActivitiesReport(activitiesData);
          break;
        default:
          generatedReports = generateOverviewReport(studentsData, institutionsData, companiesData, activitiesData);
      }

      setReports(generatedReports);

    } catch (error) {
      console.error('Error loading reports data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateOverviewReport = (students, institutions, companies, activities) => {
    const totalStudents = students.length;
    const totalInstitutions = institutions.length;
    const totalCompanies = companies.length;
    const pendingInstitutions = institutions.filter(inst => inst.status === 'pending').length;
    const pendingCompanies = companies.filter(comp => comp.status === 'pending').length;
    
    const totalApplications = students.reduce((acc, student) => 
      acc + (student.applications ? student.applications.length : 0), 0
    );

    const recentActivities = activities
      .sort((a, b) => (b.timestamp?.toDate() || 0) - (a.timestamp?.toDate() || 0))
      .slice(0, 10);

    return [
      {
        title: 'System Overview Report',
        type: 'overview',
        data: {
          totalStudents,
          totalInstitutions,
          totalCompanies,
          pendingInstitutions,
          pendingCompanies,
          totalApplications,
          systemHealth: 'Excellent',
          dataUpdated: new Date().toLocaleString()
        },
        charts: [
          { label: 'Students', value: totalStudents, color: 'primary' },
          { label: 'Institutions', value: totalInstitutions, color: 'success' },
          { label: 'Companies', value: totalCompanies, color: 'info' }
        ]
      },
      {
        title: 'Recent System Activities',
        type: 'activities',
        data: recentActivities
      }
    ];
  };

  const generateUsersReport = (students, institutions, companies) => {
    const studentGrowth = students.filter(s => {
      const regDate = s.createdAt?.toDate();
      return regDate && regDate.getMonth() === new Date().getMonth();
    }).length;

    const institutionGrowth = institutions.filter(i => {
      const regDate = i.createdAt?.toDate();
      return regDate && regDate.getMonth() === new Date().getMonth();
    }).length;

    return [
      {
        title: 'User Growth Report',
        type: 'users',
        data: {
          totalUsers: students.length + institutions.length + companies.length,
          newStudentsThisMonth: studentGrowth,
          newInstitutionsThisMonth: institutionGrowth,
          activeUsers: students.length + institutions.filter(i => i.status === 'active').length + companies.filter(c => c.status === 'approved').length,
          inactiveUsers: institutions.filter(i => i.status !== 'active').length + companies.filter(c => c.status !== 'approved').length
        }
      }
    ];
  };

  const generateApplicationsReport = (students) => {
    const applications = students.flatMap(student => 
      student.applications ? student.applications.map(app => ({
        ...app,
        studentName: student.fullName || student.email
      })) : []
    );

    const statusCount = {
      pending: applications.filter(app => app.status === 'pending').length,
      admitted: applications.filter(app => app.status === 'admitted').length,
      rejected: applications.filter(app => app.status === 'rejected').length,
      waitlisted: applications.filter(app => app.status === 'waitlisted').length
    };

    return [
      {
        title: 'Applications Report',
        type: 'applications',
        data: {
          totalApplications: applications.length,
          statusBreakdown: statusCount,
          admissionRate: applications.length > 0 ? ((statusCount.admitted / applications.length) * 100).toFixed(1) + '%' : '0%',
          popularCourses: getPopularCourses(applications)
        }
      }
    ];
  };

  const generateActivitiesReport = (activities) => {
    const recentActivities = activities
      .sort((a, b) => (b.timestamp?.toDate() || 0) - (a.timestamp?.toDate() || 0))
      .slice(0, 20);

    const activityTypes = {};
    recentActivities.forEach(activity => {
      activityTypes[activity.action] = (activityTypes[activity.action] || 0) + 1;
    });

    return [
      {
        title: 'System Activities Report',
        type: 'activities',
        data: {
          totalActivities: recentActivities.length,
          activityTypes,
          recentActivities: recentActivities
        }
      }
    ];
  };

  const getPopularCourses = (applications) => {
    const courseCount = {};
    applications.forEach(app => {
      if (app.courseName) {
        courseCount[app.courseName] = (courseCount[app.courseName] || 0) + 1;
      }
    });
    
    return Object.entries(courseCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([course, count]) => ({ course, count }));
  };

  const exportReport = (report) => {
    const reportData = JSON.stringify(report, null, 2);
    const blob = new Blob([reportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report-${report.type}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="text-center">Loading reports...</div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">System Reports</h5>
      </div>
      <div className="card-body">
        {/* Report Type Selector */}
        <div className="row mb-4">
          <div className="col-md-6">
            <label className="form-label">Report Type</label>
            <select
              className="form-select"
              value={selectedReport}
              onChange={(e) => setSelectedReport(e.target.value)}
            >
              <option value="overview">System Overview</option>
              <option value="users">User Analytics</option>
              <option value="applications">Applications</option>
              <option value="activities">System Activities</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label">Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              <option value="all">All Time</option>
              <option value="month">This Month</option>
              <option value="week">This Week</option>
              <option value="today">Today</option>
            </select>
          </div>
          <div className="col-md-2 d-flex align-items-end">
            <button 
              className="btn btn-outline-secondary w-100"
              onClick={loadReportsData}
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Reports Display */}
        {(reports || []).map((report, index) => (
          <div key={index} className="card mb-4">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h6 className="card-title mb-0">{report.title}</h6>
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => exportReport(report)}
              >
                Export Report
              </button>
            </div>
            <div className="card-body">
              {renderReportContent(report)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const renderReportContent = (report) => {
  switch (report.type) {
    case 'overview':
      return <OverviewReport data={report.data} charts={report.charts} />;
    case 'users':
      return <UsersReport data={report.data} />;
    case 'applications':
      return <ApplicationsReport data={report.data} />;
    case 'activities':
      return <ActivitiesReport data={report.data} />;
    default:
      return <div>No data available</div>;
  }
};

const OverviewReport = ({ data, charts }) => (
  <div>
    <div className="row">
      <div className="col-md-8">
        <div className="row">
          {(charts || []).map((chart, index) => (
            <div key={index} className="col-md-4 mb-3">
              <div className={`card bg-${chart.color} text-white`}>
                <div className="card-body text-center">
                  <h4>{chart.value}</h4>
                  <small>{chart.label}</small>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="row mt-3">
          <div className="col-md-6">
            <strong>Pending Approvals:</strong> {data.pendingInstitutions + data.pendingCompanies}
          </div>
          <div className="col-md-6">
            <strong>Total Applications:</strong> {data.totalApplications}
          </div>
          <div className="col-md-6 mt-2">
            <strong>System Health:</strong> <span className="badge bg-success">{data.systemHealth}</span>
          </div>
          <div className="col-md-6 mt-2">
            <strong>Last Updated:</strong> {data.dataUpdated}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const UsersReport = ({ data }) => (
  <div className="row">
    <div className="col-md-3">
      <div className="card bg-primary text-white">
        <div className="card-body text-center">
          <h4>{data.totalUsers}</h4>
          <small>Total Users</small>
        </div>
      </div>
    </div>
    <div className="col-md-3">
      <div className="card bg-success text-white">
        <div className="card-body text-center">
          <h4>{data.newStudentsThisMonth}</h4>
          <small>New Students (Month)</small>
        </div>
      </div>
    </div>
    <div className="col-md-3">
      <div className="card bg-info text-white">
        <div className="card-body text-center">
          <h4>{data.newInstitutionsThisMonth}</h4>
          <small>New Institutions (Month)</small>
        </div>
      </div>
    </div>
    <div className="col-md-3">
      <div className="card bg-warning text-dark">
        <div className="card-body text-center">
          <h4>{data.activeUsers}</h4>
          <small>Active Users</small>
        </div>
      </div>
    </div>
  </div>
);

const ApplicationsReport = ({ data }) => (
  <div>
    <div className="row mb-4">
      <div className="col-md-3">
        <div className="card bg-primary text-white">
          <div className="card-body text-center">
            <h4>{data.totalApplications}</h4>
            <small>Total Applications</small>
          </div>
        </div>
      </div>
      <div className="col-md-3">
        <div className="card bg-success text-white">
          <div className="card-body text-center">
            <h4>{data.statusBreakdown.admitted}</h4>
            <small>Admitted</small>
          </div>
        </div>
      </div>
      <div className="col-md-3">
        <div className="card bg-warning text-dark">
          <div className="card-body text-center">
            <h4>{data.statusBreakdown.pending}</h4>
            <small>Pending</small>
          </div>
        </div>
      </div>
      <div className="col-md-3">
        <div className="card bg-danger text-white">
          <div className="card-body text-center">
            <h4>{data.statusBreakdown.rejected}</h4>
            <small>Rejected</small>
          </div>
        </div>
      </div>
    </div>
    
    <div className="row">
      <div className="col-md-6">
        <h6>Admission Rate: {data.admissionRate}</h6>
      </div>
    </div>

    {data.popularCourses && data.popularCourses.length > 0 && (
      <div className="mt-3">
        <h6>Most Popular Courses:</h6>
        <ul className="list-group">
          {data.popularCourses.map((course, index) => (
            <li key={index} className="list-group-item d-flex justify-content-between">
              <span>{course.course}</span>
              <span className="badge bg-primary">{course.count} applications</span>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

const ActivitiesReport = ({ data }) => (
  <div>
    <div className="row mb-4">
      <div className="col-md-4">
        <div className="card bg-info text-white">
          <div className="card-body text-center">
            <h4>{data.totalActivities}</h4>
            <small>Total Activities</small>
          </div>
        </div>
      </div>
    </div>

    <h6>Recent Activities:</h6>
    <div className="table-responsive">
      <table className="table table-striped">
        <thead>
          <tr>
            <th>Action</th>
            <th>User</th>
            <th>Time</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {(data.recentActivities || []).map((activity, index) => (
            <tr key={index}>
              <td>{activity.action}</td>
              <td>{activity.user}</td>
              <td>
                {activity.timestamp ? 
                  new Date(activity.timestamp.toDate()).toLocaleString() : 
                  'N/A'
                }
              </td>
              <td>
                <span className={`badge ${
                  activity.status === 'Completed' ? 'bg-success' :
                  activity.status === 'Pending' ? 'bg-warning' : 'bg-secondary'
                }`}>
                  {activity.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export default SystemReports;