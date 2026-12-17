import { useEffect, useState } from "react";
import "./styles.css";

const emptyForm = { name: "", email: "", department: "", salary: "" };
const API_URL = "/employees";

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      // Keep the status message when the server does not return JSON.
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiStatus, setApiStatus] = useState("checking");

  async function loadEmployees() {
    try {
      const data = await request(API_URL);
      setEmployees(data);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
    request("/api/health")
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function saveEmployee(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const url = editId ? `${API_URL}/${editId}` : API_URL;

    try {
      await request(url, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, salary: Number(form.salary) }),
      });
      setForm(emptyForm);
      setEditId(null);
      setNotice(editId ? "Employee details updated." : "Employee added to the directory.");
      await loadEmployees();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  function editEmployee(employee) {
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      salary: String(employee.salary),
    });
    setEditId(employee.id);
    setNotice("");
    setError("");
  }

  async function deleteEmployee(employee) {
    if (!window.confirm(`Remove ${employee.name} from the employee directory?`)) return;
    setError("");
    setNotice("");
    try {
      await request(`${API_URL}/${employee.id}`, { method: "DELETE" });
      if (editId === employee.id) {
        setEditId(null);
        setForm(emptyForm);
      }
      setNotice(`${employee.name} was removed.`);
      await loadEmployees();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function cancelEdit() {
    setEditId(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
  }

  const formattedSalary = (salary) =>
    new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(salary);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="People Desk home">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>people<span className="brand-light">desk</span></span>
        </a>
        <div className="topbar-meta">
          <span className={`service-status status-${apiStatus}`}>
            <span className="status-dot" />
            API {apiStatus}
          </span>
          <span className="topbar-divider" />
          <span className="workspace-label">PEOPLE OPERATIONS</span>
        </div>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">DIRECTORY <span>/</span> TEAM</p>
          <h1>Employee directory</h1>
          <p className="heading-copy">Manage your people, all in one place.</p>
        </div>
        <div className="head-count" aria-live="polite">
          <span className="count-number">{employees.length.toString().padStart(2, "0")}</span>
          <span className="count-label">TEAM MEMBERS</span>
        </div>
      </section>

      {error && <div className="feedback feedback-error" role="alert">{error}</div>}
      {notice && <div className="feedback feedback-success" role="status">{notice}</div>}

      <section className="workspace">
        <div className="directory-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR ORGANIZATION</p>
              <h2>All employees</h2>
            </div>
            <button className="quiet-button" type="button" onClick={loadEmployees} disabled={loading}>
              Refresh list
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">EMPLOYEE</th>
                  <th scope="col">DEPARTMENT</th>
                  <th scope="col">ANNUAL SALARY</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td className="empty-state" colSpan="4">Loading employee records...</td></tr>
                ) : employees.length === 0 ? (
                  <tr>
                    <td className="empty-state" colSpan="4">
                      <span className="empty-title">Your directory is ready.</span>
                      Add your first employee using the form.
                    </td>
                  </tr>
                ) : employees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div className="employee-cell">
                        <span className="avatar" aria-hidden="true">{employee.name.trim().charAt(0).toUpperCase()}</span>
                        <span className="employee-info">
                          <span className="employee-name">{employee.name}</span>
                          <span className="employee-email">{employee.email}</span>
                        </span>
                      </div>
                    </td>
                    <td><span className="department-label">{employee.department}</span></td>
                    <td className="salary-cell">{formattedSalary(employee.salary)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="action-button" type="button" onClick={() => editEmployee(employee)} aria-label={`Edit ${employee.name}`} title="Edit employee">Edit</button>
                        <button className="action-button action-delete" type="button" onClick={() => deleteEmployee(employee)} aria-label={`Delete ${employee.name}`} title="Delete employee">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            <span>{employees.length} {employees.length === 1 ? "record" : "records"}</span>
            <span>Synced with employee service</span>
          </div>
        </div>

        <aside className="form-panel">
          <div className="form-heading">
            <span className="form-index">{editId ? "02" : "01"}</span>
            <div>
              <p className="eyebrow">EMPLOYEE RECORD</p>
              <h2>{editId ? "Edit details" : "Add a person"}</h2>
            </div>
          </div>
          <form onSubmit={saveEmployee}>
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" placeholder="e.g. Maya Chen" value={form.name} onChange={handleChange} maxLength="100" required />

            <label htmlFor="email">Work email</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="maya@company.com" value={form.email} onChange={handleChange} required />

            <label htmlFor="department">Department</label>
            <input id="department" name="department" placeholder="e.g. Design" value={form.department} onChange={handleChange} maxLength="100" required />

            <label htmlFor="salary">Annual salary <span className="field-unit">USD</span></label>
            <div className="salary-input">
              <span aria-hidden="true">$</span>
              <input id="salary" name="salary" type="number" min="0" step="0.01" placeholder="0.00" value={form.salary} onChange={handleChange} required />
            </div>

            <div className="form-actions">
              {editId && <button className="cancel-button" type="button" onClick={cancelEdit}>Cancel</button>}
              <button className="submit-button" type="submit" disabled={saving}>
                {saving ? "Saving..." : editId ? "Save changes" : "Add employee"}
              </button>
            </div>
          </form>
          <p className="form-note"><span aria-hidden="true">i</span> Changes are saved to the employee database.</p>
        </aside>
      </section>

      <footer className="page-footer">
        <span>PEOPLE DESK <span className="footer-separator">/</span> INTERNAL DIRECTORY</span>
        <span>Employee Management System</span>
      </footer>
    </main>
  );
}

export default App;