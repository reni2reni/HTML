// Splash_NI.js - SPLASH ARENA 2D 初期設定データ
// このファイルを本体HTMLと同じフォルダに置くと、初回起動時・初期値リセット時の基準データになります。
window.SPLASH_NI_DEFAULT = {
  "selectedWeaponIndex": 3,
  "selectedMapIndex": 2,
  "battleDurationSec": 180,
  "mapFlowMode": "cycle",
  "continueRunMode": true,
  "controlMode": "auto",
  "bgmVolume": 0.55,
  "seVolume": 0.75,
  "muted": false,
  "weaponCustomMap": {
    "shooter": {
      "strength": 2,
      "defense": 2,
      "agility": 5,
      "chargeMode": "by_weapon",
      "blockByEnemy": {
        "shooter": false,
        "charger": true,
        "slosher": false,
        "roller": false,
        "blaster": true
      }
    },
    "charger": {
      "strength": 3,
      "defense": 2,
      "agility": 2,
      "chargeMode": "by_weapon",
      "blockByEnemy": {
        "shooter": true,
        "charger": false,
        "slosher": false,
        "roller": false,
        "blaster": true
      }
    },
    "slosher": {
      "strength": 4,
      "defense": 3,
      "agility": 2,
      "chargeMode": "by_weapon",
      "blockByEnemy": {
        "shooter": false,
        "charger": true,
        "slosher": false,
        "roller": false,
        "blaster": false
      }
    },
    "roller": {
      "strength": 4,
      "defense": 3,
      "agility": 2,
      "chargeMode": "by_weapon",
      "blockByEnemy": {
        "shooter": false,
        "charger": true,
        "slosher": false,
        "roller": false,
        "blaster": false
      }
    },
    "blaster": {
      "strength": 3,
      "defense": 3,
      "agility": 4,
      "chargeMode": "by_weapon",
      "blockByEnemy": {
        "shooter": true,
        "charger": true,
        "slosher": false,
        "roller": false,
        "blaster": false
      }
    }
  }
};
