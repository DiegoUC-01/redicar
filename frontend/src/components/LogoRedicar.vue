<script setup>
import logo from '@/assets/logo-redicar.webp'
defineProps({ alto: { type: Number, default: 48 } })
</script>

<template>
  <img :src="logo" alt="REDICAR Serviteca" class="logo-img" :style="{ height: `${alto}px` }" />
</template>

<style scoped>
.logo-img { display: block; width: auto; max-width: 100%; object-fit: contain; }
</style>
