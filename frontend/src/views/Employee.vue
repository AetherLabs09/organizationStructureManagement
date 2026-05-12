<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>员工管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增员工
          </el-button>
        </div>
      </template>
      
      <div class="filter-bar">
        <el-select v-model="filterOrg" placeholder="选择组织" clearable @change="loadEmployees">
          <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
        </el-select>
        <el-select v-model="filterDept" placeholder="选择部门" clearable @change="loadEmployees" style="margin-left: 10px">
          <el-option v-for="dept in departments" :key="dept.id" :label="dept.name" :value="dept.id" />
        </el-select>
        <el-input v-model="searchText" placeholder="搜索员工姓名/工号" style="width: 200px; margin-left: 10px" clearable @keyup.enter="loadEmployees" />
      </div>
      
      <el-table :data="filteredEmployees" border>
        <el-table-column prop="employee_no" label="工号" width="120" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="org_name" label="所属组织" />
        <el-table-column prop="department_name" label="所属部门" />
        <el-table-column prop="position_name" label="岗位" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusName(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="join_date" label="入职日期" width="120" />
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="handleTransfer(row)">调动</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="工号" required>
          <el-input v-model="form.employee_no" />
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="所属组织" required>
          <el-select v-model="form.org_id" placeholder="选择组织" style="width: 100%" @change="handleOrgChange">
            <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属部门">
          <el-select v-model="form.department_id" placeholder="选择部门" style="width: 100%" clearable>
            <el-option v-for="dept in formDepartments" :key="dept.id" :label="dept.name" :value="dept.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="岗位">
          <el-select v-model="form.position_id" placeholder="选择岗位" style="width: 100%" clearable>
            <el-option v-for="pos in formPositions" :key="pos.id" :label="pos.name" :value="pos.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="入职日期">
          <el-date-picker v-model="form.join_date" type="date" placeholder="选择日期" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="在职" value="active" />
            <el-option label="离职" value="inactive" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="transferDialogVisible" title="员工调动" width="500px">
      <el-form :model="transferForm" label-width="100px">
        <el-form-item label="员工">
          <el-input :value="transferForm.employee_name" disabled />
        </el-form-item>
        <el-form-item label="调动类型" required>
          <el-select v-model="transferForm.transfer_type" style="width: 100%">
            <el-option label="跨组织调动" value="org" />
            <el-option label="跨部门调动" value="department" />
            <el-option label="跨岗位调动" value="position" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标组织" v-if="transferForm.transfer_type === 'org'" required>
          <el-select v-model="transferForm.to_org_id" placeholder="选择组织" style="width: 100%">
            <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标部门" v-if="transferForm.transfer_type === 'department'" required>
          <el-select v-model="transferForm.to_department_id" placeholder="选择部门" style="width: 100%">
            <el-option v-for="dept in transferDepartments" :key="dept.id" :label="dept.name" :value="dept.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标岗位" v-if="transferForm.transfer_type === 'position'" required>
          <el-select v-model="transferForm.to_position_id" placeholder="选择岗位" style="width: 100%">
            <el-option v-for="pos in transferPositions" :key="pos.id" :label="pos.name" :value="pos.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="调动原因">
          <el-input v-model="transferForm.reason" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="transferDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleTransferSubmit">提交审批</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { empApi, orgApi, deptApi, posApi, transferApi } from '../api'

const employees = ref([])
const organizations = ref([])
const departments = ref([])
const positions = ref([])
const filterOrg = ref('')
const filterDept = ref('')
const searchText = ref('')
const dialogVisible = ref(false)
const transferDialogVisible = ref(false)
const isEdit = ref(false)
const formDepartments = ref([])
const formPositions = ref([])
const transferDepartments = ref([])
const transferPositions = ref([])

const form = ref({
  employee_no: '',
  name: '',
  org_id: '',
  department_id: '',
  position_id: '',
  join_date: '',
  status: 'active'
})

const transferForm = ref({
  employee_id: '',
  employee_name: '',
  transfer_type: 'org',
  to_org_id: '',
  to_department_id: '',
  to_position_id: '',
  reason: ''
})

const dialogTitle = computed(() => isEdit.value ? '编辑员工' : '新增员工')

const filteredEmployees = computed(() => {
  if (!searchText.value) return employees.value
  const search = searchText.value.toLowerCase()
  return employees.value.filter(e => 
    e.name.toLowerCase().includes(search) || 
    e.employee_no.toLowerCase().includes(search)
  )
})

const getStatusType = (status) => {
  const map = { active: 'success', inactive: 'info', transferred: 'warning' }
  return map[status] || ''
}

const getStatusName = (status) => {
  const map = { active: '在职', inactive: '离职', transferred: '已调动' }
  return map[status] || status
}

const loadOrganizations = async () => {
  try {
    organizations.value = await orgApi.getAll()
  } catch (error) {
    ElMessage.error('加载组织列表失败')
  }
}

const loadEmployees = async () => {
  try {
    const params = {}
    if (filterOrg.value) params.org_id = filterOrg.value
    if (filterDept.value) params.department_id = filterDept.value
    employees.value = await empApi.getAll(params)
  } catch (error) {
    ElMessage.error('加载员工列表失败')
  }
}

const handleOrgChange = async (orgId) => {
  form.value.department_id = ''
  form.value.position_id = ''
  if (orgId) {
    formDepartments.value = await deptApi.getAll({ org_id: orgId })
    formPositions.value = await posApi.getAll({ org_id: orgId })
  } else {
    formDepartments.value = []
    formPositions.value = []
  }
}

const handleAdd = () => {
  isEdit.value = false
  form.value = {
    employee_no: '',
    name: '',
    org_id: '',
    department_id: '',
    position_id: '',
    join_date: '',
    status: 'active'
  }
  formDepartments.value = []
  formPositions.value = []
  dialogVisible.value = true
}

const handleEdit = async (emp) => {
  isEdit.value = true
  form.value = { ...emp }
  if (emp.org_id) {
    formDepartments.value = await deptApi.getAll({ org_id: emp.org_id })
    formPositions.value = await posApi.getAll({ org_id: emp.org_id })
  }
  dialogVisible.value = true
}

const handleDelete = async (emp) => {
  try {
    await ElMessageBox.confirm('确定要删除该员工吗？', '提示', {
      type: 'warning'
    })
    await empApi.delete(emp.id)
    ElMessage.success('删除成功')
    loadEmployees()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  try {
    if (isEdit.value) {
      await empApi.update(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await empApi.create(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadEmployees()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  }
}

const handleTransfer = async (emp) => {
  transferForm.value = {
    employee_id: emp.id,
    employee_name: emp.name,
    transfer_type: 'org',
    to_org_id: '',
    to_department_id: '',
    to_position_id: '',
    reason: ''
  }
  if (emp.org_id) {
    transferDepartments.value = await deptApi.getAll({ org_id: emp.org_id })
    transferPositions.value = await posApi.getAll({ org_id: emp.org_id })
  }
  transferDialogVisible.value = true
}

watch(() => transferForm.value.transfer_type, (type) => {
  transferForm.value.to_org_id = ''
  transferForm.value.to_department_id = ''
  transferForm.value.to_position_id = ''
})

const handleTransferSubmit = async () => {
  try {
    await transferApi.create(transferForm.value)
    ElMessage.success('调动申请已提交')
    transferDialogVisible.value = false
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '提交失败')
  }
}

onMounted(() => {
  loadOrganizations()
  loadEmployees()
})
</script>

<style scoped>
.page-container {
  height: 100%;
}

.page-card {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-bar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}
</style>
