import pytest

from app.structures import (
    ActionStack,
    AlertQueue,
    CircularArray,
    LinkedSensorList,
    binary_search,
    linear_search,
    merge_sort,
)


def sensor(sensor_id, name):
    return {"id": sensor_id, "name": name, "plot_name": "Petak A", "metric_label": "pH"}


def test_linked_list_append_remove_and_restore_position():
    linked = LinkedSensorList()
    linked.append(sensor("NF-01", "Satu"))
    linked.append(sensor("NF-02", "Dua"))
    linked.append(sensor("NF-03", "Tiga"))

    index, removed = linked.remove("NF-02")

    assert index == 1
    assert removed["id"] == "NF-02"
    linked.insert(index, removed)
    assert [item["id"] for item in linked.to_list()] == ["NF-01", "NF-02", "NF-03"]


def test_linked_list_rejects_missing_sensor_and_preserves_tail():
    linked = LinkedSensorList()
    linked.append(sensor("NF-01", "Satu"))
    linked.remove("NF-01")
    linked.append(sensor("NF-02", "Dua"))

    with pytest.raises(KeyError):
        linked.remove("NF-404")
    assert [item["id"] for item in linked.to_list()] == ["NF-02"]


def test_queue_is_fifo_and_stack_is_lifo_with_fixed_capacity():
    queue = AlertQueue()
    queue.enqueue("first")
    queue.enqueue("second")
    assert queue.dequeue() == "first"
    assert queue.dequeue() == "second"
    with pytest.raises(IndexError):
        queue.dequeue()

    stack = ActionStack(capacity=2)
    stack.push("oldest")
    stack.push("middle")
    stack.push("newest")
    assert stack.pop() == "newest"
    assert stack.pop() == "middle"
    with pytest.raises(IndexError):
        stack.pop()


def test_circular_array_overwrites_oldest_and_calculates_trend():
    readings = CircularArray(capacity=3, values=[52, 48, 44])
    readings.append(38)

    assert readings.to_list() == [48, 44, 38]
    assert readings.trend() == "turun"
    assert CircularArray(values=[10, 10.1]).trend() == "stabil"


def test_merge_sort_binary_and_linear_search():
    sensors = [sensor("NF-03", "Barat"), sensor("NF-01", "NPK Barat"), sensor("NF-02", "Utara")]
    sorted_sensors = merge_sort(sensors, lambda item: item["id"])

    assert [item["id"] for item in sorted_sensors] == ["NF-01", "NF-02", "NF-03"]
    assert binary_search(sorted_sensors, "NF-02")["name"] == "Utara"
    assert binary_search(sorted_sensors, "NF-99") is None
    assert [item["id"] for item in linear_search(sensors, "npk")] == ["NF-01"]
