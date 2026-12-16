# badminton-calculator

一个手机优先、轻量的羽毛球费用 AA 计算器，页面地址：

<https://choi975.github.io/badminton-calculator/>

![计算器预览](designs/badminton-calculator/preview-mobile.png)

## 调整数字

长按数字框约 0.25 秒后，上滑增加、下滑减少，手指停住后松手即可就近选定。快速拨动后松手，滚轮会惯性减速、对齐并自动收起。滚动中再次按住可以刹停并继续调整。单击场地时长可在整小时与半小时之间切换。

## 计算规则

- 场地费 = `70 / 3 × 场地时长`
- 场地费计算后向上取整为整元
- 球费 = `球 1 单价 × 球 1 颗数 + 球 2 单价 × 球 2 颗数`
- 总价 = 场地费 + 球费
- 男女都有时，女性每人比男性少付 `3.50` 元
- 只有单一性别时，直接按该类人数均摊
- 所有输入项都会保存在当前浏览器中，下次打开自动恢复

设女性每人应付 `x` 元，则：

```text
男性人数 × (x + 3.50) + 女性人数 × x = 总价
```

## 优先报名优惠券

点击右上角的滑杆图标启用优惠券。选择男女优惠人数和返还额度（10% 至 50%）。第一行显示原价，第二行显示折后价。收起面板立即恢复普通均摊。浏览器记住优惠设置，每次打开默认关闭。

按支付比例折算人数，例如九折参与者按 0.9 人计算。用折算后的人数反推原价，女生先减 3.50 元再打折。结算文本将优惠总额列入场地费，折后实收目标为实际场地费加球费。各单价显示时四舍五入到分，逐人收款可能产生尾差。

## 本地预览

```powershell
python -m http.server 4311 --directory designs
```

打开 <http://localhost:4311/badminton-calculator/index.html>。

## 测试

```powershell
node tests/calculator.test.js
```

站点由 GitHub Actions 自动发布，部署内容来自 `designs/badminton-calculator/`。
