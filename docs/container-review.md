# Kiểm tra vật chứa bằng collider Unity (2026-12-07)

Cách đo: trong Unity, instantiate từng prefab của 2.412 prop trong PropDatabase, bắn lưới 11×11 tia từ trên xuống collider, ghi độ cao chạm. Từ đó suy ra:

- **hollow / divided**: có sàn thấp chiếm ≥ 35% lòng, thành cao hơn sàn ≥ 30% chiều cao (divided: có vách ngăn giữa lòng).
- **shallow**: sàn thấp, thành chỉ cao hơn 12–30%.
- **flatTop**: ≥ 30% mặt trên là một mặt phẳng ở đỉnh, đặt đồ lên được ổn định.
- **curved**: mặt trên cong / nhọn. Vẫn chất đồng lên nhau được về vật lý nhưng đồ dễ lăn.
- **leaky**: tia xuyên qua nhiều (collider hở / mảnh).

Đo chỉ nhìn **collider**, không hiểu ý nghĩa object, nên có nhiễu (ghế, kính, tai nghe cũng có “lòng”). Cần người xem lại hai bảng dưới.

Tổng theo Unity: curved 1403, flatTop 935, hollow 32, leaky 18, shallow 15, divided 9.

## A. Hai bên cùng là vật chứa (31) — dùng được
| ID | Catalog cũ | Unity đo | Cao (m) | Sàn (m) | Thành (m) |
|---|---|---|---|---|---|
| tray_4 | hollow | hollow | 1.81 | 0.29 | 1.81 |
| tray_5 | hollow | hollow | 1.56 | 0.5 | 1.56 |
| ToGo_Tray_1 | divided | hollow | 1.58 | 0.14 | 1.21 |
| Z_Berrry_Box_1 | hollow | hollow | 2.17 | 0.18 | 2.17 |
| Z_Berrry_Box_2 | hollow | hollow | 2.17 | 0.18 | 2.17 |
| Z_Berrry_Box_3 | hollow | hollow | 2.17 | 0.04 | 2.17 |
| Z_Fruit_Basket_1 | hollow | divided | 1.89 | 0.25 | 1.87 |
| Z_Fruit_Basket_2 | hollow | divided | 1.89 | 0.25 | 1.87 |
| Z_Cardboard_Box_2 | hollow | hollow | 2.44 | 0.27 | 2.44 |
| Z_WoodCrate_Large | hollow | hollow | 2.73 | 0.36 | 2.73 |
| 479_trashbin | hollow | hollow | 6.59 | 1.53 | 6.59 |
| wood_basket | hollow | hollow | 1.59 | 0.08 | 1.57 |
| WoodCrate_Small | hollow | hollow | 1.45 | 0.21 | 1.45 |
| Cardboard_Box_3 | hollow | hollow | 1.83 | 0.28 | 1.83 |
| JF_Box_Cardboard_Small_003 | hollow | hollow | 1.14 | 0.2 | 1.14 |
| HEA_Fas_Basket_01 | divided | hollow | 7.24 | 0.66 | 5.63 |
| HEA_Fas_Shoppingcart_01 | hollow | divided | 9.38 | 3.7 | 9.0 |
| HEA_Fru_Z_Berrry_Box_1_01 | hollow | hollow | 2.23 | 0.25 | 2.21 |
| HEA_Fru_Z_Berrry_Box_2_01 | hollow | hollow | 2.24 | 0.38 | 2.22 |
| HEA_Fru_Z_Berrry_Box_3_01 | hollow | hollow | 2.24 | 0.25 | 2.24 |
| HEA_Fru_Z_Cardboard_Box_1_01 | hollow | hollow | 2.3 | 0.28 | 2.3 |
| HEA_Fru_Z_Cardboard_Box_3_01 | divided | divided | 2.3 | 0.28 | 2.3 |
| HEA_Fru_Z_Cardboard_Box_2_01 | hollow | hollow | 2.35 | 0.31 | 2.35 |
| HEA_Fru_Z_Box_Fancy_01 | hollow | hollow | 2.47 | 0.32 | 2.47 |
| HEA_Fru_Z_WoodCrate_Large_01 | hollow | hollow | 2.77 | 0.31 | 2.77 |
| HEA_Fru_Basket_grape_1_01 | divided | shallow | 8.79 | 1.86 | 4.35 |
| HEA_Cmt_Makeupbox_01 | divided | divided | 2.16 | 0.87 | 2.16 |
| HEA_Cmt_Makeupbox_02 | divided | divided | 2.16 | 0.87 | 2.16 |
| HEA_Spo_Tennisbasket_01 | hollow | hollow | 8.91 | 4.68 | 8.91 |
| HEA_Spo_Tennisbasket_02 | hollow | hollow | 8.91 | 4.68 | 8.91 |
| HEA_Fim_Mug_01 | hollow | hollow | 4.4 | 0.22 | 4.4 |

## B. Unity thấy có lòng, catalog cũ không ghi là vật chứa (25) — cần xác nhận
| ID | Catalog cũ | Unity đo | Cao (m) | Sàn (m) | Thành (m) |
|---|---|---|---|---|---|
| SugarTongs | none | shallow | 1.21 | 0.98 | 1.16 |
| Basket_grape_1 | lookConcave | hollow | 6.69 | 3.72 | 6.69 |
| Basket_grape_2 | lookConcave | hollow | 6.69 | 3.72 | 6.69 |
| Basket_grape_3 | lookConcave | hollow | 6.69 | 3.72 | 6.69 |
| 259_train | none | shallow | 3.24 | 2.65 | 3.24 |
| Xmas_shoes_24 | none | hollow | 1.78 | 0.92 | 1.78 |
| HEA_Far_Wheelbarrow_01 | lookConcave | shallow | 5.36 | 4.55 | 5.36 |
| HEA_Brf_Wafflemaker_01 | none | hollow | 7.73 | 2.19 | 7.73 |
| HEA_Vlt_Chocolatebar_01 | none | shallow | 1.05 | 0.63 | 0.86 |
| HEA_Vlt_Ringbox_01 | named | hollow | 11.74 | 3.56 | 8.18 |
| HEA_Scg_Wickerchair_01 | none | shallow | 3.42 | 2.69 | 3.35 |
| HEA_Scg_Gardenbench_01 | none | divided | 4.16 | 1.76 | 4.03 |
| HEA_Fin_Headphone_01 | none | shallow | 3.76 | 1.63 | 2.43 |
| HEA_Fin_Headphone_02 | none | shallow | 3.72 | 1.62 | 2.59 |
| HEA_Fas_Glasses_02 | none | shallow | 0.9 | 0.68 | 0.86 |
| HEA_Fru_Z_Fruit_Basket_1_01 | leaky | shallow | 5.84 | 0.0 | 2.36 |
| HEA_Fru_Z_Fruit_Basket_2_01 | leaky | shallow | 5.84 | 0.0 | 2.36 |
| HEA_Bat_Toilet_01 | lookConcave | hollow | 11.35 | 6.19 | 10.78 |
| HEA_Ski_Skigoggle_01 | none | shallow | 1.02 | 0.78 | 0.91 |
| HEA_Ski_Skigoggle_02 | none | shallow | 1.02 | 0.78 | 0.91 |
| HEA_Ber_Traywood_01 | named | hollow | 0.41 | 0.26 | 0.41 |
| HEA_Hsp_Ctscan_01 | none | divided | 7.37 | 2.68 | 6.92 |
| HEA_Hsp_Ctscan_02 | none | divided | 7.37 | 2.68 | 6.92 |
| HEA_Fim_Chair_01 | none | shallow | 7.39 | 5.82 | 7.24 |
| HEA_Fim_Chair_02 | none | shallow | 7.39 | 5.82 | 7.24 |

## C. Catalog cũ ghi là vật chứa, collider Unity KHÔNG chứa được (9) — đề xuất bỏ
| ID | Catalog cũ | Unity đo | Cao (m) | Sàn (m) | Thành (m) |
|---|---|---|---|---|---|
| 1216_tart_03 | shallow | flatTop | 1.1 |  |  |
| CeremonySet_2 | shallow | flatTop | 1.07 |  |  |
| Papaya_Green_Half | shallow | flatTop | 1.42 |  |  |
| Z_Box_Fancy | hollow | leaky | 2.18 |  |  |
| FF_Pizza_7 | shallow | curved | 1.17 |  |  |
| HEA_Brf_Pastabowl_01 | shallow | curved | 1.6 |  |  |
| HEA_Rtg_Mancalagame_01 | shallow | flatTop | 0.6 |  |  |
| HEA_Uds_Treasurechest_01 | hollow | flatTop | 8.84 |  |  |
| HEA_Hsp_Patientmonitor_01 | shallow | flatTop | 1.69 |  |  |

Ghi chú C: tart, đĩa trà, papaya, mancala, patient monitor có collider đặc phủ kín lòng (chỉ đặt lên trên). Z_Box_Fancy collider chỉ có đáy, không có thành. Treasure chest đang đóng nắp ở collider. Pizza / pasta bowl collider cong.
