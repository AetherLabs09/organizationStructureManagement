<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>部门管理</span>
          <el-button type="primary" @click="handleAdd(null)" :disabled="!selectedOrg">
            <el-icon><Plus /></el-icon>
            新增部门
          </el-button>
        </div>
      </template>
      
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card shadow="never" class="tree-card">
            <template #header>
              <el-select v-model="selectedOrg" placeholder="选择组织" style="width: 100%" @change="loadDeptTree">
                <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
              </el-select>
            </template>
            <el-tree
              v-if="deptTree.length"
              :data="deptTree"
              :props="{ label: 'name', children: 'children' }"
              node-key="id"
              default-expand-all
              highlight-current
              @node-click="handleNodeClick"
            >
              <template #default="{ node, data }">
                <span class="tree-node">
                  <el-icon><Folder /></el-icon>
                  <span>{{ data.name }}</span>
                </span>
              </template>
            </el-tree>
            <el-empty v-else description="请选择组织" :image-size="60" />
          </el-card>
        </el-col>
        
        <el-col :span="18">
          <el-card shadow="never" class="detail-card">
            <template #header>
              <span>{{ selectedDept ? '部门详情' : '请选择部门' }}</span>
            </template>
            
            <div v-if="selectedDept" class="dept-detail">
              <el-descriptions :column="2" border>
                <el-descriptions-item label="部门名称">{{ selectedDept.name }}</el-descriptions-item>
                <el-descriptions-item label="部门编码">{{ selectedDept.code }}</el-descriptions-item>
                <el-descriptions-item label="层级">{{ selectedDept.level }}</el-descriptions-item>
                <el-descriptions-item label="业务线">{{ selectedDept.business_line || '-' }}</el-descriptions-item>
                <el-descriptions-item label="状态">
                  <el-tag :type="selectedDept.status === 'active' ? 'success' : 'info'">
                    {{ selectedDept.status === 'active' ? '启用' : '停用' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="创建时间">{{ selectedDept.created_at }}</el-descriptions-item>
              </el-descriptions>
              
              <div class="action-buttons">
                <el-button type="primary" @click="handleAdd(selectedDept)">新增下级部门</el-button>
                <el-button @click="handleEdit(selectedDept)">编辑</el-button>
                <el-button type="danger" @click="handleDelete(selectedDept)">删除</el-button>
              </div>
              
              <el-divider />
              
              <h4>部门员工</h4>
              <el-table :data="employees" border>
                <el-table-column prop="employee_no" label="工号" />
                <el-table-column prop="name" label="姓名" />
                <el-table-column prop="position_name" label="岗位" />
                <el-table-column prop="status" label="状态">
                  <template #default="{ row }">
                    <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                      {{ row.status === 'active' ? '在职' : '离职' }}
                    </el-tag>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            
            <el-empty v-else description="请从左侧选择一个部门查看详情" />
          </el-card>
        </el-col>
      </el-row>
    </el-card>
    
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="部门名称" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="部门编码" required>
          <el-input v-model="form.code" />
        </el-form-item>
        <el-form-item label="业务线">
          <el-input v-model="form.business_line" placeholder="如：业务线、职能线、区域线" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="active" />
            <el-option label="停用" value="inactive" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orgApi, deptApi, empApi } from '../api'

const organizations = ref([])
const selectedOrg = ref(null)
const deptTree = ref([])
const selectedDept = ref(null)
const employees = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  name: '',
  code: '',
  org_id: '',
  parent_id: null,
  business_line: '',
  status: 'active'
})

const dialogTitle = computed(() => isEdit.value ? '编辑部门' : '新增部门')

const loadOrganizations = async () => {
  try {
    organizations.value = await orgApi.getAll()
  } catch (error) {
    ElMessage.error('加载组织列表失败')
  }
}

const loadDeptTree = async () => {
  if (!selectedOrg.value) {
    deptTree.value = []
    return
  }
  try {
    deptTree.value = await deptApi.getTree(selectedOrg.value)
    selectedDept.value = null
    employees.value = []
  } catch (error) {
    ElMessage.error('加载部门树失败')
  }
}

const handleNodeClick = async (data) => {
  selectedDept.value = data
  try {
    employees.value = await empApi.getAll({ department_id: data.id })
  } catch (error) {
    console.error(error)
  }
}

const handleAdd = (parent) => {
  if (!selectedOrg.value) {
    ElMessage.warning('请先选择组织')
    return
  }
  isEdit.value = false
  form.value = {
    name: '',
    code: '',
    org_id: selectedOrg.value,
    parent_id: parent?.id || null,
    business_line: '',
    status: 'active'
  }
  dialogVisible.value = true
}

const handleEdit = (dept) => {
  isEdit.value = true
  form.value = { ...dept }
  dialogVisible.value = true
}

const handleDelete = async (dept) => {
  try {
    await ElMessageBox.confirm('确定要删除该部门吗？', '提示', {
      type: 'warning'
    })
    await deptApi.delete(dept.id)
    ElMessage.success('删除成功')
    loadDeptTree()
    selectedDept.value = null
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  try {
    if (isEdit.value) {
      await deptApi.update(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await deptApi.create(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadDeptTree()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  }
}

onMounted(() => {
  loadOrganizations()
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

.tree-card {
  height: calc(100vh - 160px);
  overflow: auto;
}

.tree-node {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-card {
  height: calc(100vh - 160px);
  overflow: auto;
}

.dept-detail {
  padding: 10px 0;
}

.action-buttons {
  margin-top: 20px;
}
</style>
