<template>
  <div class="page-container">
    <el-card class="page-card">
      <template #header>
        <div class="card-header">
          <span>人员调配管理</span>
        </div>
      </template>
      
      <el-tabs v-model="activeTab">
        <el-tab-pane label="待审批" name="pending">
          <el-table :data="pendingTransfers" border>
            <el-table-column prop="employee_no" label="工号" width="120" />
            <el-table-column prop="employee_name" label="姓名" width="100" />
            <el-table-column label="调动类型" width="120">
              <template #default="{ row }">
                <el-tag>{{ getTransferTypeName(row.transfer_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="原组织" width="150">
              <template #default="{ row }">{{ row.from_org_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="目标组织" width="150">
              <template #default="{ row }">{{ row.to_org_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="原部门" width="150">
              <template #default="{ row }">{{ row.from_department_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="目标部门" width="150">
              <template #default="{ row }">{{ row.to_department_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="原岗位" width="150">
              <template #default="{ row }">{{ row.from_position_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="目标岗位" width="150">
              <template #default="{ row }">{{ row.to_position_name || '-' }}</template>
            </el-table-column>
            <el-table-column prop="reason" label="调动原因" />
            <el-table-column prop="apply_date" label="申请时间" width="180" />
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button type="success" size="small" @click="handleApprove(row)">批准</el-button>
                <el-button type="danger" size="small" @click="handleReject(row)">驳回</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        
        <el-tab-pane label="已审批" name="processed">
          <el-table :data="processedTransfers" border>
            <el-table-column prop="employee_no" label="工号" width="120" />
            <el-table-column prop="employee_name" label="姓名" width="100" />
            <el-table-column label="调动类型" width="120">
              <template #default="{ row }">
                <el-tag>{{ getTransferTypeName(row.transfer_type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="原组织" width="150">
              <template #default="{ row }">{{ row.from_org_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="目标组织" width="150">
              <template #default="{ row }">{{ row.to_org_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="原部门" width="150">
              <template #default="{ row }">{{ row.from_department_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="目标部门" width="150">
              <template #default="{ row }">{{ row.to_department_name || '-' }}</template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.status === 'approved' ? 'success' : 'danger'">
                  {{ row.status === 'approved' ? '已批准' : '已驳回' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="approver" label="审批人" width="100" />
            <el-table-column prop="approve_date" label="审批时间" width="180" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { transferApi } from '../api'

const activeTab = ref('pending')
const pendingTransfers = ref([])
const processedTransfers = ref([])

const transferTypeMap = {
  org: '跨组织调动',
  department: '跨部门调动',
  position: '跨岗位调动'
}

const getTransferTypeName = (type) => transferTypeMap[type] || type

const loadTransfers = async () => {
  try {
    pendingTransfers.value = await transferApi.getAll({ status: 'pending' })
    const approved = await transferApi.getAll({ status: 'approved' })
    const rejected = await transferApi.getAll({ status: 'rejected' })
    processedTransfers.value = [...approved, ...rejected].sort((a, b) => 
      new Date(b.approve_date) - new Date(a.approve_date)
    )
  } catch (error) {
    ElMessage.error('加载调动记录失败')
  }
}

const handleApprove = async (transfer) => {
  try {
    await ElMessageBox.confirm('确定批准该调动申请吗？', '提示', {
      type: 'warning'
    })
    await transferApi.approve(transfer.id, { approver: 'admin' })
    ElMessage.success('已批准调动申请')
    loadTransfers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '操作失败')
    }
  }
}

const handleReject = async (transfer) => {
  try {
    await ElMessageBox.confirm('确定驳回该调动申请吗？', '提示', {
      type: 'warning'
    })
    await transferApi.reject(transfer.id, { approver: 'admin' })
    ElMessage.success('已驳回调动申请')
    loadTransfers()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.response?.data?.error || '操作失败')
    }
  }
}

onMounted(() => {
  loadTransfers()
})

watch(activeTab, () => {
  loadTransfers()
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
</style>
