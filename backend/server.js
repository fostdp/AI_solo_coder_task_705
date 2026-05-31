const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
const PARAMS_FILE = path.join(DATA_DIR, 'params.json');
const SNAPSHOTS_FILE = path.join(DATA_DIR, 'snapshots.json');
const TOOLS_FILE = path.join(DATA_DIR, 'ancient_water_tools.json');
const EFFICIENCY_CURVES_FILE = path.join(DATA_DIR, 'efficiency_curves.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJsonFile(filePath, defaultData = []) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('读取文件失败:', e);
  }
  return defaultData;
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getNextId(items) {
  if (items.length === 0) return 1;
  return Math.max(...items.map(item => item.id)) + 1;
}

app.get('/api/params', (req, res) => {
  const params = readJsonFile(PARAMS_FILE);
  params.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(params.slice(0, 50));
});

app.post('/api/params', (req, res) => {
  const params = readJsonFile(PARAMS_FILE);
  const newItem = {
    id: getNextId(params),
    ...req.body,
    timestamp: new Date().toISOString()
  };
  params.push(newItem);
  writeJsonFile(PARAMS_FILE, params);
  res.json({ id: newItem.id, message: '参数保存成功' });
});

app.get('/api/snapshots', (req, res) => {
  const operationId = req.query.operation_id;
  let snapshots = readJsonFile(SNAPSHOTS_FILE);
  
  if (operationId) {
    snapshots = snapshots.filter(s => s.operation_id == operationId);
  }
  
  snapshots.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(snapshots.slice(0, 100));
});

app.post('/api/snapshots', (req, res) => {
  const snapshots = readJsonFile(SNAPSHOTS_FILE);
  const newItem = {
    id: getNextId(snapshots),
    ...req.body,
    timestamp: new Date().toISOString()
  };
  snapshots.push(newItem);
  writeJsonFile(SNAPSHOTS_FILE, snapshots);
  res.json({ id: newItem.id, message: '快照保存成功' });
});

app.delete('/api/params/:id', (req, res) => {
  let params = readJsonFile(PARAMS_FILE);
  let snapshots = readJsonFile(SNAPSHOTS_FILE);
  
  const id = parseInt(req.params.id);
  params = params.filter(p => p.id !== id);
  snapshots = snapshots.filter(s => s.operation_id !== id);
  
  writeJsonFile(PARAMS_FILE, params);
  writeJsonFile(SNAPSHOTS_FILE, snapshots);
  res.json({ message: '删除成功' });
});

app.get('/api/efficiency/analysis', (req, res) => {
  const operationId = req.query.operation_id;
  let snapshots = readJsonFile(SNAPSHOTS_FILE);
  
  if (operationId) {
    snapshots = snapshots.filter(s => s.operation_id == operationId);
  }
  
  if (snapshots.length === 0) {
    res.json({
      error: '没有足够的快照数据进行分析',
      average_volumetric_efficiency: 0,
      average_mechanical_efficiency: 0,
      flow_rate_trend: [],
      efficiency_trend: []
    });
    return;
  }
  
  snapshots.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  
  const validSnapshots = snapshots.filter(s => s.theoretical_flow_rate > 0);
  
  const avgVolumetricEfficiency = validSnapshots.length > 0
    ? validSnapshots.reduce((sum, s) => sum + (s.volumetric_efficiency || 0), 0) / validSnapshots.length
    : 0;
  
  const avgMechanicalEfficiency = validSnapshots.length > 0
    ? validSnapshots.reduce((sum, s) => sum + (s.mechanical_efficiency || 0), 0) / validSnapshots.length
    : 0;
  
  const avgWearFactor = snapshots.reduce((sum, s) => sum + (s.wear_factor || 0), 0) / snapshots.length;
  const avgMeshingError = snapshots.reduce((sum, s) => sum + (s.meshing_error || 0), 0) / snapshots.length;
  const totalChainJumps = Math.max(...snapshots.map(s => s.chain_jump_count || 0));
  
  const submergedDepths = snapshots.map(s => s.submerged_depth || 0);
  const avgSubmergedDepth = submergedDepths.reduce((a, b) => a + b, 0) / snapshots.length;
  
  const step = Math.max(1, Math.floor(snapshots.length / 20));
  const flowRateTrend = [];
  const efficiencyTrend = [];
  const waterLevelTrend = [];
  const submergedDepthTrend = [];
  
  for (let i = 0; i < snapshots.length; i += step) {
    const s = snapshots[i];
    flowRateTrend.push({
      time: new Date(s.timestamp).toLocaleTimeString(),
      actual: s.water_flow_rate || 0,
      theoretical: s.theoretical_flow_rate || 0
    });
    efficiencyTrend.push({
      time: new Date(s.timestamp).toLocaleTimeString(),
      volumetric: s.volumetric_efficiency || 0,
      mechanical: s.mechanical_efficiency || 0
    });
    waterLevelTrend.push({
      time: new Date(s.timestamp).toLocaleTimeString(),
      level: s.water_level || 0
    });
    submergedDepthTrend.push({
      time: new Date(s.timestamp).toLocaleTimeString(),
      depth: s.submerged_depth || 0,
      fillRatio: s.effective_fill_ratio || 0
    });
  }
  
  res.json({
    total_snapshots: snapshots.length,
    average_volumetric_efficiency: avgVolumetricEfficiency,
    average_mechanical_efficiency: avgMechanicalEfficiency,
    average_wear_factor: avgWearFactor,
    average_meshing_error: avgMeshingError,
    average_submerged_depth: avgSubmergedDepth,
    total_chain_jumps: totalChainJumps,
    flow_rate_trend: flowRateTrend,
    efficiency_trend: efficiencyTrend,
    water_level_trend: waterLevelTrend,
    submerged_depth_trend: submergedDepthTrend,
    initial_water_level: snapshots[0].water_level || 0,
    final_water_level: snapshots[snapshots.length - 1].water_level || 0
  });
});

app.get('/api/water-tools', (req, res) => {
  const tools = readJsonFile(TOOLS_FILE, []);
  res.json(tools);
});

app.get('/api/water-tools/:id', (req, res) => {
  const tools = readJsonFile(TOOLS_FILE, []);
  const tool = tools.find(t => t.id === parseInt(req.params.id));
  if (tool) {
    res.json(tool);
  } else {
    res.status(404).json({ error: '工具未找到' });
  }
});

app.get('/api/efficiency/curve', (req, res) => {
  const { toolId, speedMin, speedMax, angleMin, angleMax } = req.query;
  const tools = readJsonFile(TOOLS_FILE, []);
  const tool = tools.find(t => t.id === parseInt(toolId || 1)) || tools[0];
  
  if (!tool) {
    res.status(404).json({ error: '工具未找到' });
    return;
  }
  
  const minSpeed = parseFloat(speedMin || 1);
  const maxSpeed = parseFloat(speedMax || 15);
  const minAngle = parseFloat(angleMin || 15);
  const maxAngle = parseFloat(angleMax || 50);
  
  const speedCurve = [];
  const angleCurve = [];
  
  const baseSpeed = tool.parameters?.default_speed || 5;
  const baseAngle = tool.parameters?.default_angle || 30;
  
  for (let speed = minSpeed; speed <= maxSpeed; speed += 0.5) {
    const speedFactor = speed / 10;
    const optimalEfficiency = Math.exp(-Math.pow(speedFactor - 0.6, 2) * 2);
    const theoreticalFlow = speed * 0.3 * Math.sin(baseAngle * Math.PI / 180) * 0.0045 * 1000;
    
    speedCurve.push({
      speed: speed,
      efficiency: optimalEfficiency * tool.typical_efficiency,
      theoretical_flow: theoreticalFlow,
      actual_flow: theoreticalFlow * optimalEfficiency
    });
  }
  
  for (let angle = minAngle; angle <= maxAngle; angle += 1) {
    const angleRad = angle * Math.PI / 180;
    const angleFactor = angle / 45;
    const optimalEfficiency = Math.sin(angleRad) * Math.exp(-Math.pow(angleFactor - 0.8, 2) * 1.5);
    const theoreticalFlow = baseSpeed * 0.3 * Math.sin(angleRad) * 0.0045 * 1000;
    
    angleCurve.push({
      angle: angle,
      efficiency: Math.max(0, optimalEfficiency * tool.typical_efficiency),
      theoretical_flow: theoreticalFlow,
      actual_flow: theoreticalFlow * Math.max(0, optimalEfficiency)
    });
  }
  
  const submergedCurve = [];
  for (let depth = 0; depth <= 0.15; depth += 0.01) {
    const depthRatio = depth / 0.15;
    const fillEfficiency = 1 - Math.exp(-depthRatio * 4);
    const flowRate = baseSpeed * 0.3 * fillEfficiency * 10;
    
    submergedCurve.push({
      submerged_depth: depth,
      fill_ratio: fillEfficiency,
      flow_rate: flowRate,
      volumetric_efficiency: fillEfficiency * 100
    });
  }
  
  res.json({
    tool_name: tool.name,
    base_parameters: {
      speed: baseSpeed,
      angle: baseAngle
    },
    speed_curve: speedCurve,
    angle_curve: angleCurve,
    submerged_curve: submergedCurve,
    typical_values: {
      flow_rate: tool.typical_flow_rate,
      efficiency: tool.typical_efficiency
    }
  });
});

app.get('/api/tools/comparison', (req, res) => {
  const tools = readJsonFile(TOOLS_FILE, []);
  
  const comparison = tools.map(tool => ({
    id: tool.id,
    name: tool.name,
    type: tool.type,
    dynasty: tool.dynasty,
    max_lift_height: tool.max_lift_height,
    typical_flow_rate: tool.typical_flow_rate,
    typical_efficiency: tool.typical_efficiency,
    material: tool.material,
    power_source: tool.type.includes('animal') ? '畜力' : 
                  tool.type.includes('water') ? '水力' : '人力'
  }));
  
  comparison.sort((a, b) => a.typical_efficiency - b.typical_efficiency);
  
  res.json({
    tools: comparison,
    summary: {
      total_count: tools.length,
      avg_efficiency: comparison.reduce((sum, t) => sum + t.typical_efficiency, 0) / comparison.length,
      max_flow_rate: Math.max(...comparison.map(t => t.typical_flow_rate)),
      max_lift_height: Math.max(...comparison.map(t => t.max_lift_height))
    }
  });
});

app.use(express.static(path.join(__dirname, '../frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
