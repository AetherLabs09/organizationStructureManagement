import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

api.interceptors.response.use(
  response => response.data,
  error => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

export const orgApi = {
  getAll: (params) => api.get('/organizations', { params }),
  getTree: () => api.get('/organizations/tree'),
  getById: (id) => api.get(`/organizations/${id}`),
  create: (data) => api.post('/organizations', data),
  update: (id, data) => api.put(`/organizations/${id}`, data),
  delete: (id) => api.delete(`/organizations/${id}`)
}

export const deptApi = {
  getAll: (params) => api.get('/departments', { params }),
  getTree: (orgId) => api.get(`/departments/tree/${orgId}`),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`)
}

export const posApi = {
  getAll: (params) => api.get('/positions', { params }),
  getStandard: () => api.get('/positions/standard'),
  getById: (id) => api.get(`/positions/${id}`),
  create: (data) => api.post('/positions', data),
  update: (id, data) => api.put(`/positions/${id}`, data),
  delete: (id) => api.delete(`/positions/${id}`),
  batchDistribute: (data) => api.post('/positions/batch-distribute', data)
}

export const empApi = {
  getAll: (params) => api.get('/employees', { params }),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  delete: (id) => api.delete(`/employees/${id}`)
}

export const transferApi = {
  getAll: (params) => api.get('/transfers', { params }),
  getById: (id) => api.get(`/transfers/${id}`),
  create: (data) => api.post('/transfers', data),
  approve: (id, data) => api.put(`/transfers/${id}/approve`, data),
  reject: (id, data) => api.put(`/transfers/${id}/reject`, data)
}

export const versionApi = {
  getAll: () => api.get('/versions'),
  getById: (id) => api.get(`/versions/${id}`),
  create: (data) => api.post('/versions', data),
  compare: (id1, id2) => api.get(`/versions/compare/${id1}/${id2}`),
  delete: (id) => api.delete(`/versions/${id}`)
}
