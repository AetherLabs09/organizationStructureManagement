<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>组织架构版本历史</span>
          <el-button type="primary" @click="handleCreateVersion">
            <el-icon><Plus /></el-icon>
            保存当前版本
          </el-button>
        </div>
      </template>
      
      <el-row :gutter="20">
        <el-col :span="8">
          <el-card shadow="never" class="version-list">
            <template #header>
              <span>版本列表</span>
            </template>
            <el-timeline>
              <el-timeline-item
                v-for="version in versions"
                :key="version.id"
                :timestamp="version.version_date"
                placement="top"
              >
                <el-card 
                  shadow="hover" 
                  :class="{ 'version-card': true, 'active': selectedVersion?.id === version.id }"
                  @click="selectVersion(version)"
                >
                  <h4>{{ version.version_name }}</h4>
                  <p>{{ version.description || '无描述' }}</p>
                </el-card>
              </el-timeline-item>
            </el-timeline>
          </el-card>
        </el-col>
        
        <el-col :span="16">
          <el-card shadow="never" class="version-detail">
            <template #header>
              <div class="detail-header">
                <span>{{ selectedVersion ? '版本详情' : '请选择版本' }}</span>
                <div v-if="selectedVersion">
                  <el-button @click="handleCompare" :disabled="!compareVersion">对比差异</el-button>
                  <el-button type="danger" @click="handleDelete">删除版本</el-button>
                </div>
              </div>
            </template>
            
            <div v-if="selectedVersion">
              <el-descriptions :column="2" border>
                <el-descriptions-item label="版本名称">{{ selectedVersion.version_name }}</el-descriptions-item>
                <el-descriptions-item label="版本日期">{{ selectedVersion.version_date }}</el-descriptions-item>
                <el-descriptions-item label="描述" :span="2">{{ selectedVersion.description || '-' }}</el-descriptions-item>
              </el-descriptions>
              
              <el-divider />
              
              <el-tabs>
                <el-tab-pane label="组织架构">
                  <el-table :data="snapshot.organizations" border max-height="400">
                    <el-table-column prop="name" label="组织名称" />
                    <el-table-column prop="code" label="编码" />
                    <el-table-column prop="type" label="类型">
                      <template #default="{ row }">
                        <el-tag>{{ getOrgTypeName(row.type) }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column prop="status" label="状态">
                      <template #default="{ row }">
                        <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                          {{ row.status === 'active' ? '启用' : '停用' }}
                        </el-tag>
                      </template>
                    </el-table-column>
                  </el-table>
                </el-tab-pane>
                <el-tab-pane label="部门">
                  <el-table :data="snapshot.departments" border max-height="400">
                    <el-table-column prop="name" label="部门名称" />
                    <el-table-column prop="code" label="编码" />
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
                <el-tab-pane label="岗位">
                  <el-table :data="snapshot.positions" border max-height="400">
                    <el-table-column prop="name" label="岗位名称" />
                    <el-table-column prop="code" label="编码" />
                    <el-table-column prop="level" label="职级" />
                    <el-table-column prop="sequence" label="序列" />
                  </el-table>
                </el-tab-pane>
                <el-tab-pane label="员工">
                  <el-table :data="snapshot.employees" border max-height="400">
                    <el-table-column prop="employee_no" label="工号" />
                    <el-table-column prop="name" label="姓名" />
                    <el-table-column prop="status" label="状态">
                      <template #default="{ row }">
                        <el-tag :type="row.status === 'active' ? 'success' : 'info'">
                          {{ row.status === 'active' ? '在职' : '离职' }}
                        </el-tag>
                      </template>
                    </el-table-column>
                  </el-table>
                </el-tab-pane>
              </el-tabs>
            </div>
            
            <el-empty v-else description="请从左侧选择一个版本查看详情" />
          </el-card>
        </el-col>
      </el-row>
    </el-card>
    
    <el-dialog v-model="createDialogVisible" title="保存版本" width="500px">
      <el-form :model="createForm" label-width="100px">
        <el-form-item label="版本名称" required>
          <el-input v-model="createForm.version_name" placeholder="如：2024年度组织架构" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" :rows="3" placeholder="版本说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitCreate">保存</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="compareDialogVisible" title="版本对比" width="900px">
      <div v-if="compareResult">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="版本1">{{ compareResult.version1.name }} ({{ compareResult.version1.date }})</el-descriptions-item>
          <el-descriptions-item label="版本2">{{ compareResult.version2.name }} ({{ compareResult.version2.date }})</el-descriptions-item>
        </el-descriptions>
        
        <el-divider />
        
        <el-tabs>
          <el-tab-pane label="组织变更">
            <el-row :gutter="20">
              <el-col :span="8">
                <h4>新增组织</h4>
                <el-tag v-for="org in compareResult.organizations.added" :key="org.id" style="margin: 4px">
                  {{ org.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>删除组织</h4>
                <el-tag v-for="org in compareResult.organizations.removed" :key="org.id" type="danger" style="margin: 4px">
                  {{ org.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>未变更</h4>
                <el-tag v-for="org in compareResult.organizations.unchanged" :key="org.id" type="info" style="margin: 4px">
                  {{ org.name }}
                </el-tag>
              </el-col>
            </el-row>
          </el-tab-pane>
          <el-tab-pane label="部门变更">
            <el-row :gutter="20">
              <el-col :span="8">
                <h4>新增部门</h4>
                <el-tag v-for="dept in compareResult.departments.added" :key="dept.id" style="margin: 4px">
                  {{ dept.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>删除部门</h4>
                <el-tag v-for="dept in compareResult.departments.removed" :key="dept.id" type="danger" style="margin: 4px">
                  {{ dept.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>未变更</h4>
                <el-tag v-for="dept in compareResult.departments.unchanged" :key="dept.id" type="info" style="margin: 4px">
                  {{ dept.name }}
                </el-tag>
              </el-col>
            </el-row>
          </el-tab-pane>
          <el-tab-pane label="员工变更">
            <el-row :gutter="20">
              <el-col :span="8">
                <h4>新增员工</h4>
                <el-tag v-for="emp in compareResult.employees.added" :key="emp.id" style="margin: 4px">
                  {{ emp.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>离职员工</h4>
                <el-tag v-for="emp in compareResult.employees.removed" :key="emp.id" type="danger" style="margin: 4px">
                  {{ emp.name }}
                </el-tag>
              </el-col>
              <el-col :span="8">
                <h4>在职员工</h4>
                <el-tag v-for="emp in compareResult.employees.unchanged" :key="emp.id" type="info" style="margin: 4px">
                  {{ emp.name }}
                </el-tag>
              </el-col>
            </el-row>
          </el-tab-pane>
        </el-tabs>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { versionApi } from '../api'

const versions = ref([])
const selectedVersion = ref(null)
const snapshot = ref({})
const compareVersion = ref(null)
const createDialogVisible = ref(false)
const compareDialogVisible = ref(false)
const compareResult = ref(null)
const createForm = ref({
  version_name: '',
  description: ''
})

const orgTypeMap = {
  group: '集团总部',
  sub_group: '子集团',
  branch_company: '分公司',
  subsidiary: '子公司',
  branch: '分支机构'
}

const getOrgTypeName = (type) => orgTypeMap[type] || type

const loadVersions = async () => {
  try {
    versions.value = await versionApi.getAll()
  } catch (error) {
    ElMessage.error('加载版本列表失败')
  }
}

const selectVersion = async (version) => {
  try {
    const data = await versionApi.getById(version.id)
    selectedVersion.value = version
    snapshot.value = data.snapshot || {}
    
    if (compareVersion.value && compareVersion.value !== version.id) {
      // 可以选择第二个版本进行对比
    } else {
      compareVersion.value = version.id
    }
  } catch (error) {
    ElMessage.error('加载版本详情失败')
  }
}

const handleCreateVersion = () => {
  createForm.value = {
    version_name: '',
    description: ''
  }
  createDialogVisible.value = true
}

const handleSubmitCreate = async () => {
  if (!createForm.value.version_name) {
    ElMessage.warning('请输入版本名称')
    return
  }
  try {
    await versionApi.create(createForm.value)
    ElMessage.success('版本保存成功')
    createDialogVisible.value = false
    loadVersions()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '保存失败')
  }
}

const handleCompare = async () => {
  if (!selectedVersion.value || versions.value.length < 2) {
    ElMessage.warning('需要至少两个版本才能对比')
    return
  }
  
  const otherVersion = versions.value.find(v => v.id !== selectedVersion.value.id)
  if (!otherVersion) return
  
  try {
    compareResult.value = await versionApi.compare(selectedVersion.value.id, otherVersion.id)
    compareDialogVisible.value = true
  } catch (error) {
    ElMessage.error('对比失败')
  }
}

const handleDelete = async () => {
  try {
    await ElMessageBox.confirm('确定要删除该版本吗？', '提示', {
      type: 'warning'
    })
    await versionApi.delete(selectedVersion.value.id)
    ElMessage.success('删除成功')
    selectedVersion.value = null
    loadVersions()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '删除失败')
    }
  }
}

onMounted(() => {
  loadVersions()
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

.version-list {
  height: calc(100vh - 160px);
  overflow: auto;
}

.version-card {
  cursor: pointer;
  transition: all 0.3s;
}

.version-card.active {
  border-color: #409eff;
}

.version-card h4 {
  margin: 0 0 8px 0;
}

.version-card p {
  margin: 0;
  color: #909399;
  font-size: 12px;
}

.version-detail {
  height: calc(100vh - 160px);
  overflow: auto;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
