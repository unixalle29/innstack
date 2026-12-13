# Неосистемы · Кейс №2. Гостиничный бизнес

Материалы по автоматизации бронирования, размещения и управления номерным фондом гостиницы.

## 1. BPMN-схема процесса

[Открыть схему в полном размере](diagrams/booking-process-bpmn.svg)

[![BPMN-схема бронирования и заселения](diagrams/booking-process-bpmn.svg)](diagrams/booking-process-bpmn.svg)

### Роли

- **Гость** — выбирает даты, номер и тариф, подтверждает бронь, заселяется и выезжает.
- **Администратор** — проверяет данные и оплату, регистрирует заезд, закрывает бронь и счёт.
- **Менеджер** — управляет тарифами и квотами, согласует исключения и смотрит отчёт по загрузке.
- **Система** — проверяет доступность, создаёт бронь, меняет статусы номеров и отправляет уведомления.

### Ключевые точки принятия решений

1. **Номер свободен на выбранные даты?** Если нет — гость меняет даты или критерии поиска и возвращается к выбору.
2. **Данные и оплата в порядке?** Если нет — бронь уходит менеджеру на согласование исключения или отмену.
3. **Заезд подтверждён?** После регистрации номер переводится в статус «занят», а по выезду — в «свободен».

## 2. ER-модель базы данных

[Открыть ER-диаграмму в полном размере](diagrams/hotel-database-er.svg)

[![ER-диаграмма гостиничного бизнеса](diagrams/hotel-database-er.svg)](diagrams/hotel-database-er.svg)

### Назначение основных таблиц

| Таблица | Назначение |
|---|---|
| `guests` | Гости: контактные данные, документ, дата создания записи. |
| `bookings` | Бронирования: гость, номер, тариф, даты, статус и итоговая стоимость. |
| `booking_guests` | Гости, проживающие по конкретной брони, включая основного гостя. |
| `room_types` | Категории номеров: вместимость, площадь и описание. |
| `rooms` | Физический номерной фонд: номер, этаж, статус проживания и статус уборки. |
| `rates` | Тарифы категорий номеров с периодом действия и условиями отмены. |
| `services` | Дополнительные услуги: название, цена и единица измерения. |
| `booking_services` | Услуги, добавленные к бронированию, их количество и стоимость. |
| `payments` | Платежи по бронированию: сумма, способ, статус и дата оплаты. |
| `financial_operations` | Финансовые операции: начисления, возвраты и корректировки. |

Связи построены через внешние ключи:
`guests → bookings`, `bookings → booking_guests`, `room_types → rooms`,
`room_types → rates`, `rooms → bookings`, `rates → bookings`,
`bookings → booking_services`, `services → booking_services`,
`bookings → payments`, `bookings → financial_operations`.

## 3. SQL-запрос: загрузка номерного фонда за период

```sql
WITH params AS (
    SELECT DATE '2026-12-01' AS date_from,
           DATE '2026-12-31' AS date_to
),
period_days AS (
    SELECT generate_series(date_from, date_to - 1, INTERVAL '1 day')::date AS stay_date
    FROM params
),
occupied AS (
    SELECT r.room_id,
           COUNT(*) AS occupied_nights
    FROM rooms r
    CROSS JOIN period_days d
    JOIN bookings b
      ON b.room_id = r.room_id
     AND b.status IN ('CONFIRMED', 'COMPLETED')
     AND d.stay_date >= b.check_in
     AND d.stay_date < b.check_out
    GROUP BY r.room_id
)
SELECT
    COUNT(*) AS rooms_total,
    (SELECT COUNT(*) FROM period_days) AS nights_in_period,
    COALESCE(SUM(o.occupied_nights), 0) AS occupied_room_nights,
    ROUND(
        100.0 * COALESCE(SUM(o.occupied_nights), 0)
        / NULLIF(COUNT(*) * (SELECT COUNT(*) FROM period_days), 0),
        2
    ) AS occupancy_percent
FROM rooms r
LEFT JOIN occupied o USING (room_id);
```

Запрос считает количество занятых номеро-ночей за период и итоговый процент загрузки номерного фонда. Для отчёта по конкретному отелю добавьте фильтр `WHERE r.hotel_id = :hotel_id` в CTE `occupied` и итоговый `SELECT`.
