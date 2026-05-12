<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>岗位管理</span>
          <div>
            <el-button @click="showDistributeDialog">
              <el-icon><Upload /></el-icon>
              批量下发
            </el-button>
            <el-button type="primary" @click="handleAdd">
              <el-icon><Plus /></el-icon>
              新增岗位
            </el-button>
          </div>
        </div>
      </template>
      
      <el-tabs v-model="activeTab">
        <el-tab-pane label="标准岗位库" name="standard">
          <el-table :data="standardPositions" border>
            <el-table-column prop="code" label="岗位编码" width="120" />
            <el-table-column prop="name" label="岗位名称" />
            <el-table-column prop="level" label="职级" width="80" />
            <el-table-column prop="sequence" label="岗位序列" width="120" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
                <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        
        <el-tab-pane label="子公司岗位" name="custom">
          <div class="filter-bar">
            <el-select v-model="filterOrg" placeholder="选择组织" clearable @change="loadPositions">
              <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
            </el-select>
          </div>
          <el-table :data="customPositions" border>
            <el-table-column prop="code" label="岗位编码" width="120" />
            <el-table-column prop="name" label="岗位名称" />
            <el-table-column prop="org_name" label="所属组织" width="150" />
            <el-table-column prop="level" label="职级" width="80" />
            <el-table-column prop="sequence" label="岗位序列" width="120" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                  {{ row.status === 'active' ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button link type="primary" @click="handleEdit(row)">编辑</el-button>
                <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
    
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="岗位名称" required>
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="岗位编码" required>
          <el-input v-model="form.code" />
        </el-form-item>
        <el-form-item label="职级">
          <el-input-number v-model="form.level" :min="1" :max="20" />
        </el-form-item>
        <el-form-item label="岗位序列">
          <el-input v-model="form.sequence" placeholder="如：管理序列、技术序列、职能序列" />
        </el-form-item>
        <el-form-item label="所属组织" v-if="!form.is_standard">
          <el-select v-model="form.org_id" placeholder="选择组织" style="width: 100%">
            <el-option v-for="org in organizations" :key="org.id" :label="org.name" :value="org.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否标准岗" v-if="!isEdit">
          <el-switch v-model="form.is_standard" />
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
    
    <el-dialog v-model="distributeDialogVisible" title="批量下发标准岗位" width="600px">
      <el-form label-width="100px">
        <el-form-item label="选择岗位">
          <el-checkbox-group v-model="selectedPositions">
            <el-checkbox v-for="pos in standardPositions" :key="pos.id" :label="pos.id">
              {{ pos.name }} ({{ pos.code }})
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="目标组织">
          <el-checkbox-group v-model="targetOrgs">
            <el-checkbox v-for="org in organizations" :key="org.id" :label="org.id">
              {{ org.name }}
            </el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="distributeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleDistribute">下发</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { posApi, orgApi } from '../api'

const activeTab = ref('standard')
const standardPositions = ref([])
const customPositions = ref([])
const organizations = ref([])
const filterOrg = ref('')
const dialogVisible = ref(false)
const distributeDialogVisible = ref(false)
const isEdit = ref(false)
const selectedPositions = ref([])
const targetOrgs = ref([])
const form = ref({
  name: '',
  code: '',
  level: 1,
  sequence: '',
  org_id: null,
  is_standard: true,
  status: 'active'
})

const dialogTitle = computed(() => isEdit.value ? '编辑岗位' : '新增岗位')

const loadOrganizations = async () => {
  try {
    organizations.value = await orgApi.getAll()
  } catch (error) {
    ElMessage.error('加载组织列表失败')
  }
}

const loadPositions = async () => {
  try {
    standardPositions.value = await posApi.getStandard()
    const params = { is_standard: false }
    if (filterOrg.value) {
      params.org_id = filterOrg.value
    }
    customPositions.value = await posApi.getAll(params)
  } catch (error) {
    ElMessage.error('加载岗位列表失败')
  }
}

const handleAdd = () => {
  isEdit.value = false
  form.value = {
    name: '',
    code: '',
    level: 1,
    sequence: '',
    org_id: null,
    is_standard: activeTab.value === 'standard',
    status: 'active'
  }
  dialogVisible.value = true
}

const handleEdit = (pos) => {
  isEdit.value = true
  form.value = { ...pos, is_standard: pos.is_standard === 1 }
  dialogVisible.value = true
}

const handleDelete = async (pos) => {
  try {
    await ElMessageBox.confirm('确定要删除该岗位吗？', '提示', {
      type: 'warning'
    })
    await posApi.delete(pos.id)
    ElMessage.success('删除成功')
    loadPositions()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  try {
    if (isEdit.value) {
      await posApi.update(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await posApi.create(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadPositions()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '操作失败')
  }
}

const showDistributeDialog = () => {
  selectedPositions.value = []
  targetOrgs.value = []
  distributeDialogVisible.value = true
}

const handleDistribute = async () => {
  if (selectedPositions.value.length === 0) {
    ElMessage.warning('请选择要下发的岗位')
    return
  }
  if (targetOrgs.value.length === 0) {
    ElMessage.warning('请选择目标组织')
    return
  }
  try {
    const result = await posApi.batchDistribute({
      position_ids: selectedPositions.value,
      target_org_ids: targetOrgs.value
    })
    ElMessage.success(`成功下发 ${result.distributed} 个岗位`)
    distributeDialogVisible.value = false
    loadPositions()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '下发失败')
  }
}

onMounted(() => {
  loadOrganizations()
  loadPositions()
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
}
</style>
