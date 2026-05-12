<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>组织架构管理</span>
          <el-button type="primary" @click="handleAdd(null)">
            <el-icon><Plus /></el-icon>
            新增组织
          </el-button>
        </div>
      </template>
      
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card shadow="never" class="tree-card">
            <template #header>
              <span>组织架构树</span>
            </template>
            <el-tree
              :data="orgTree"
              :props="{ label: 'name', children: 'children' }"
              node-key="id"
              default-expand-all
              highlight-current
              @node-click="handleNodeClick"
            >
              <template #default="{ node, data }">
                <span class="tree-node">
                  <el-icon v-if="data.type === 'group'"><OfficeBuilding /></el-icon>
                  <el-icon v-else-if="data.type === 'sub_group'"><School /></el-icon>
                  <el-icon v-else><HomeFilled /></el-icon>
                  <span>{{ data.name }}</span>
                  <el-tag size="small" :type="getOrgTypeTag(data.type)">{{ getOrgTypeName(data.type) }}</el-tag>
                </span>
              </template>
            </el-tree>
          </el-card>
        </el-col>
        
        <el-col :span="16">
          <el-card shadow="never" class="detail-card">
            <template #header>
              <span>{{ selectedOrg ? '组织详情' : '请选择组织' }}</span>
            </template>
            
            <div v-if="selectedOrg" class="org-detail">
              <el-descriptions :column="2" border>
                <el-descriptions-item label="组织名称">{{ selectedOrg.name }}</el-descriptions-item>
                <el-descriptions-item label="组织编码">{{ selectedOrg.code }}</el-descriptions-item>
                <el-descriptions-item label="组织类型">{{ getOrgTypeName(selectedOrg.type) }}</el-descriptions-item>
                <el-descriptions-item label="层级">{{ selectedOrg.level }}</el-descriptions-item>
                <el-descriptions-item label="区域">{{ selectedOrg.region || '-' }}</el-descriptions-item>
                <el-descriptions-item label="状态">
                  <el-tag :type="selectedOrg.status === 'active' ? 'success' : 'info'">
                    {{ selectedOrg.status === 'active' ? '启用' : '停用' }}
                  </el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="创建时间">{{ selectedOrg.created_at }}</el-descriptions-item>
              </el-descriptions>
              
              <div class="action-buttons">
                <el-button type="primary" @click="handleAdd(selectedOrg)">新增下级</el-button>
                <el-button @click="handleEdit(selectedOrg)">编辑</el-button>
                <el-button type="danger" @click="handleDelete(selectedOrg)">删除</el-button>
              </div>
              
              <el-divider />
              
              <el-tabs>
                <el-tab-pane label="下属部门">
                  <el-table :data="departments" border>
                    <el-table-column prop="name" label="部门名称" />
                    <el-table-column prop="code" label="部门编码" />
                    <el-table-column prop="business_line" label="业务线" />
                    <el-table-column prop="status" label="状态">
                      <template #default="{ row }">
                        <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                          {{ row.status === 'active' ? '启用' : '停用' }}
                        </el-tag>
                      </template>
                    </el-table-column>
                  </el-table>
                </el-tab-pane>
                <el-tab-pane label="员工列表">
                  <el-table :data="employees" border>
                    <el-table-column prop="employee_no" label="工号" />
                    <el-table-column prop="name" label="姓名" />
                    <el-table-column prop="department_name" label="部门" />
                    <el-table-column prop="position_name" label="岗位" />
                  </el-table>
                </el-tab-pane>
              </el-tabs>
            </div>
            
            <el-empty v-else description="请从左侧选择一个组织查看详情" />
          </el-card>
        </el-col>
      </el-row>
    </el-card>
    
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="组织名称" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="组织编码" required>
          <el-input v-model="form.code" />
        </el-form-item>
        <el-form-item label="组织类型" required>
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="集团总部" value="group" />
            <el-option label="子集团" value="sub_group" />
            <el-option label="分公司" value="branch_company" />
            <el-option label="子公司" value="subsidiary" />
            <el-option label="分支机构" value="branch" />
          </el-select>
        </el-form-item>
        <el-form-item label="区域">
          <el-input v-model="form.region" />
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

const orgTree = ref([])
const selectedOrg = ref(null)
const departments = ref([])
const employees = ref([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  name: '',
  code: '',
  type: 'group',
  parent_id: null,
  region: '',
  status: 'active'
})

const dialogTitle = computed(() => isEdit.value ? '编辑组织' : '新增组织')

const orgTypeMap = {
  group: '集团总部',
  sub_group: '子集团',
  branch_company: '分公司',
  subsidiary: '子公司',
  branch: '分支机构'
}

const getOrgTypeName = (type) => orgTypeMap[type] || type

const getOrgTypeTag = (type) => {
  const map = {
    group: 'danger',
    sub_group: 'warning',
    branch_company: 'success',
    subsidiary: 'primary',
    branch: 'info'
  }
  return map[type] || ''
}

const loadOrgTree = async () => {
  try {
    orgTree.value = await orgApi.getTree()
  } catch (error) {
    ElMessage.error('加载组织架构失败')
  }
}

const handleNodeClick = async (data) => {
  selectedOrg.value = data
  try {
    departments.value = await deptApi.getAll({ org_id: data.id })
    employees.value = await empApi.getAll({ org_id: data.id })
  } catch (error) {
    console.error(error)
  }
}

const handleAdd = (parent) => {
  isEdit.value = false
  form.value = {
    name: '',
    code: '',
    type: parent ? 'subsidiary' : 'group',
    parent_id: parent?.id || null,
    region: '',
    status: 'active'
  }
  dialogVisible.value = true
}

const handleEdit = (org) => {
  isEdit.value = true
  form.value = { ...org }
  dialogVisible.value = true
}

const handleDelete = async (org) => {
  try {
    await ElMessageBox.confirm('确定要删除该组织吗？', '提示', {
      type: 'warning'
    })
    await orgApi.delete(org.id)
    ElMessage.success('删除成功')
    loadOrgTree()
    selectedOrg.value = null
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  try {
    if (isEdit.value) {
      await orgApi.update(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await orgApi.create(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadOrgTree()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  }
}

onMounted(() => {
  loadOrgTree()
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

.org-detail {
  padding: 10px 0;
}

.action-buttons {
  margin-top: 20px;
}
</style>
