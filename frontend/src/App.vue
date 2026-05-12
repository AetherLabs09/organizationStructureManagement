<template>
  <el-container class="app-container">
    <el-aside width="220px" class="app-aside">
      <div class="logo">
        <el-icon><OfficeBuilding /></el-icon>
        <span>组织架构管理</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        class="app-menu"
      >
        <el-menu-item index="/organization">
          <el-icon><DataLine /></el-icon>
          <span>组织架构</span>
        </el-menu-item>
        <el-menu-item index="/department">
          <el-icon><Grid /></el-icon>
          <span>部门管理</span>
        </el-menu-item>
        <el-menu-item index="/position">
          <el-icon><User /></el-icon>
          <span>岗位管理</span>
        </el-menu-item>
        <el-menu-item index="/employee">
          <el-icon><Avatar /></el-icon>
          <span>员工管理</span>
        </el-menu-item>
        <el-menu-item index="/transfer">
          <el-icon><Switch /></el-icon>
          <span>人员调配</span>
        </el-menu-item>
        <el-menu-item index="/version">
          <el-icon><Clock /></el-icon>
          <span>版本历史</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-main class="app-main">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeMenu = computed(() => route.path)
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
}

.app-container {
  height: 100%;
}

.app-aside {
  background: linear-gradient(180deg, #1d3557 0%, #457b9d 100%);
  color: #fff;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 18px;
  font-weight: bold;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}

.logo .el-icon {
  font-size: 24px;
}

.app-menu {
  border: none;
  background: transparent;
}

.app-menu .el-menu-item {
  color: rgba(255,255,255,0.8);
}

.app-menu .el-menu-item:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
}

.app-menu .el-menu-item.is-active {
  background: rgba(255,255,255,0.2);
  color: #fff;
}

.app-main {
  background: #f5f7fa;
  padding: 20px;
}
</style>
