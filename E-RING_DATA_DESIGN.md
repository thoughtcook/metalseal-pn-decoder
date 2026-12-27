# E-Ring 数据表重新设计

## 问题分析

用户测试的型号：
- `EEI-002410-06-14-6-SPC` (section code = 06)
- `EEE-002410-06-14-6-SPC` (section code = 06)

当前问题：
1. **Section & Wall Thickness** 部分显示不出数据（缺少 section code 06）
2. **Reference Performance** 部分显示不出数据（缺少对应的性能数据）

## 数据来源

根据 Parker Metal Seal Design Guide (Section C) 提取的数据：

### EEI (Internal Pressure Face Seal)

| Cross Section Code | Nominal Section | Z (Diametral Clearance) | C (Free Height) | t (Material Thickness) | M (Maximum Radial Width) | Seating Load (lbs/in) | Springback (inches) | Working Pressure (psi) |
|-------------------|-----------------|------------------------|-----------------|------------------------|-------------------------|----------------------|---------------------|----------------------|
| 05 | 1/16 | 0.003 | 0.074 ± 0.003 | 0.005 | 0.066 | 30 | 0.012 | 1500 |
| 06 | 3/32 | 0.003 | 0.102 ± 0.005 | 0.010 | 0.091 | 30 | 0.015 | 1500 |
| 07 | 3/32 | 0.003 | 0.108 ± 0.005 | 0.009 | 0.145 | 40 | 0.021 | 1500 |
| 08 | 3/32 | 0.003 | 0.108 ± 0.005 | 0.010 | 0.091 | 90 | 0.018 | 5000 |
| 10 | 1/8 | 0.005 | 0.140 ± 0.004 | 0.012 | 0.122 | 60 | 0.022 | 3500 |
| 11 | 1/8 | 0.005 | 0.132 ± 0.005 | 0.015 | 0.122 | 75 | 0.014 | 5500 |
| 13 | 3/16 | 0.006 | 0.218 ± 0.005 | 0.015 | 0.190 | 50 | 0.037 | 2000 |
| 15 | 1/4 | 0.008 | 0.295 ± 0.006 | 0.020 | 0.267 | 80 | 0.048 | 2000 |

### EEE (External Pressure Face Seal)

| Cross Section Code | Nominal Section | Z (Diametral Clearance) | C (Free Height) | t (Material Thickness) | M (Maximum Radial Width) | Seating Load (lbs/in) | Springback (inches) | Working Pressure (psi) |
|-------------------|-----------------|------------------------|-----------------|------------------------|-------------------------|----------------------|---------------------|----------------------|
| 05 | 1/16 | 0.003 | 0.074 ± 0.003 | 0.005 | 0.066 | 30 | 0.012 | 1500 |
| 06 | 3/32 | 0.003 | 0.102 ± 0.005 | 0.010 | 0.091 | 30 | 0.015 | 1500 |
| 07 | 3/32 | 0.003 | 0.108 ± 0.005 | 0.009 | 0.145 | 40 | 0.021 | 1500 |
| 08 | 3/32 | 0.003 | 0.108 ± 0.005 | 0.010 | 0.091 | 90 | 0.018 | 5000 |
| 10 | 1/8 | 0.005 | 0.140 ± 0.004 | 0.012 | 0.122 | 60 | 0.022 | 3500 |
| 11 | 1/8 | 0.005 | 0.132 ± 0.005 | 0.015 | 0.122 | 75 | 0.014 | 5500 |
| 13 | 3/16 | 0.006 | 0.218 ± 0.005 | 0.015 | 0.190 | 50 | 0.037 | 2000 |
| 15 | 1/4 | 0.008 | 0.295 ± 0.006 | 0.020 | 0.267 | 80 | 0.048 | 2000 |

**注意**：EEI 和 EEE 的数据表已统一，所有 section codes 的数据一致。

## 数据结构设计

### JavaScript 数据结构

```javascript
const data_ERing = {
    "05": { 
        nom: "1/16",           // Nominal Section
        freeH: 0.074,          // Free Height (C)
        tol: 0.003,            // Tolerance (±)
        t: 0.005,              // Material Thickness (Wall Thickness)
        maxRadialWidth: 0.066, // Maximum Radial Width (M)
        z: 0.003,              // Diametral Clearance (Z)
        perf: { 
            "718": {
                l: 30,         // Seating Load (lbs/in)
                p: 1500,       // Working Pressure (psi)
                s: 0.012       // Springback (inches)
            }
        }
    },
    "06": { 
        nom: "3/32",           // 修正：从 1/16 改为 3/32
        freeH: 0.102, 
        tol: 0.005, 
        t: 0.010,
        maxRadialWidth: 0.091,
        z: 0.003,
        perf: { 
            "718": {
                l: 30,
                p: 1500,
                s: 0.015
            }
        }
    },
    "07": { 
        nom: "3/32", 
        freeH: 0.108, 
        tol: 0.005, 
        t: 0.009,
        maxRadialWidth: 0.145,
        z: 0.003,
        perf: { 
            "718": {
                l: 40,
                p: 1500,
                s: 0.021
            }
        }
    },
    "08": { 
        nom: "3/32", 
        freeH: 0.108, 
        tol: 0.005, 
        t: 0.010,
        maxRadialWidth: 0.091,
        z: 0.003,
        perf: { 
            "718": {
                l: 90,
                p: 5000,
                s: 0.018
            }
        }
    },
    "10": { 
        nom: "1/8",            // 修正：从 3/32 改为 1/8
        freeH: 0.140, 
        tol: 0.004, 
        t: 0.012,
        maxRadialWidth: 0.122,
        z: 0.005,              // 修正：从 0.003 改为 0.005
        perf: { 
            "718": {
                l: 60,
                p: 3500,
                s: 0.022
            }
        }
    },
    "11": { 
        nom: "1/8", 
        freeH: 0.132, 
        tol: 0.005, 
        t: 0.015,
        maxRadialWidth: 0.122,
        z: 0.005,
        perf: { 
            "718": {
                l: 75,
                p: 5500,
                s: 0.014
            }
        }
    },
    "13": { 
        nom: "3/16",           // 修正：从 3/32 改为 3/16
        freeH: 0.218, 
        tol: 0.005, 
        t: 0.015,
        maxRadialWidth: 0.190,
        z: 0.006,              // 修正：从 0.003 改为 0.006
        perf: { 
            "718": {
                l: 50,
                p: 2000,
                s: 0.037
            }
        }
    },
    "15": { 
        nom: "1/4", 
        freeH: 0.295, 
        tol: 0.006, 
        t: 0.020,
        maxRadialWidth: 0.267,
        z: 0.008,
        perf: { 
            "718": {
                l: 80,
                p: 2000,
                s: 0.048
            }
        }
    }
};
```

## 显示字段设计

### Section & Wall Thickness 部分需要显示：

1. **Nominal Section** (已有)
   - Imperial: `nom` (如 "1/16")
   - Metric: `nom` 转换为 mm

2. **Free Height** (已有)
   - Imperial: `freeH ± tol` (如 "0.074 ± 0.003")
   - Metric: 转换为 mm

3. **Material Thickness (Wall Thickness)** (已有)
   - Imperial: `t` (如 "0.005")
   - Metric: 转换为 mm

4. **Maximum Radial Width** (新增)
   - Imperial: `maxRadialWidth` (如 "0.066")
   - Metric: 转换为 mm

### Reference Performance 部分需要显示：

1. **Reference Seating Load** (已有)
   - Imperial: `perf["718"].l` (如 "30 lbs/in")
   - Metric: 转换为 N/mm

2. **Reference Working Pressure** (已有)
   - Imperial: `perf["718"].p` (如 "1500 psi")
   - Metric: 转换为 MPa

3. **Reference Springback** (已有)
   - Imperial: `perf["718"].s` (如 "0.012")
   - Metric: 转换为 mm

## 特殊处理

### EEI 和 EEE 数据统一

经过审核修正后，EEI 和 EEE 的数据表已完全一致，所有 section codes 的数据相同，无需根据 type 进行区分处理。

### 材料性能数据

根据手册，性能数据基于 **Alloy 718 with -6 temper**。

当前代码中，E-Ring 的性能查找逻辑是：
```javascript
perfData = perfMap["718"] || perfMap["Wasp"];
matInfo = "Alloy 718";
```

这个逻辑是正确的，因为手册中的数据是基于 Alloy 718。

## 需要确认的问题

1. **Maximum Radial Width** 是否需要显示在界面上？
   - 如果显示，需要添加到 HTML 的 Section & Wall Thickness 部分
   - 如果不显示，可以只存储在数据结构中供参考

2. **Diametral Clearance (Z)** 是否需要显示？
   - 这个值用于计算 Seal Diameter (A = D ± Z)
   - 可能不需要单独显示，但需要用于计算

3. ~~**Code 13 的区分处理**~~（已解决）：
   - EEI 和 EEE 的数据已统一，无需特殊处理

4. **性能数据的材料**：
   - 是否所有 E-Ring 都使用 Alloy 718 的性能数据？
   - 还是需要根据 material code 来选择不同的性能数据？

## 建议

1. **添加所有缺失的 section codes** (06, 08, 10, 11, 13, 15)，使用修正后的数据
2. **添加 Maximum Radial Width 字段**到显示界面（如果用户需要）
3. ~~**Code 13 的特殊处理**~~（已解决，数据已统一）
4. **保持当前的材料性能查找逻辑**（使用 Alloy 718 作为默认）

请确认以上设计是否符合要求，确认后我将进行代码实现。

