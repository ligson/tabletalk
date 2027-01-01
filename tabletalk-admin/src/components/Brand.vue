<template>
  <div class="brand"><i></i>手谈 <small>TableTalk</small></div>
</template>
<style scoped>
.brand {
  display: flex;
  align-items: center;
  font-size: 23px;
  font-weight: 650;
  gap: 9px;
  color: white;
  white-space: nowrap;
}
.brand small {
  font-weight: 400;
  color: #d1e6df;
  letter-spacing: 0.04em;
}
.brand i {
  position: relative;
  border-radius: 9px;
  background: #e0b979;
  width: 32px;
  height: 32px;
}
.brand i:before,
.brand i:after {
  content: '';
  position: absolute;
  inset: 5px auto auto 5px;
  border-radius: 50%;
  background: white;
  width: 14px;
  height: 14px;
}
.brand i:after {
  inset: 13px auto auto 13px;
  background: #153933;
}
</style>
