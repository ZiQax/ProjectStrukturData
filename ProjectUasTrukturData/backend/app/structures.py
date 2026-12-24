from collections import deque
from dataclasses import dataclass
from typing import Generic, TypeVar

T = TypeVar("T")


@dataclass
class _ListNode(Generic[T]):
    value: T
    next: "_ListNode[T] | None" = None


class LinkedSensorList(Generic[T]):
    def __init__(self) -> None:
        self.head: _ListNode[T] | None = None
        self.tail: _ListNode[T] | None = None
        self.size = 0

    def append(self, value: T) -> None:
        node = _ListNode(value)
        if self.tail is None:
            self.head = self.tail = node
        else:
            self.tail.next = node
            self.tail = node
        self.size += 1

    def insert(self, index: int, value: T) -> None:
        if index < 0 or index > self.size:
            raise IndexError("Linked list insertion index out of range.")
        if index == self.size:
            self.append(value)
            return
        node = _ListNode(value)
        if index == 0:
            node.next = self.head
            self.head = node
        else:
            previous = self._node_at(index - 1)
            node.next = previous.next
            previous.next = node
        self.size += 1

    def remove(self, sensor_id: str) -> tuple[int, T]:
        previous = None
        node = self.head
        index = 0
        while node is not None:
            if node.value["id"] == sensor_id:
                if previous is None:
                    self.head = node.next
                else:
                    previous.next = node.next
                if self.tail is node:
                    self.tail = previous
                self.size -= 1
                return index, node.value
            previous, node = node, node.next
            index += 1
        raise KeyError(sensor_id)

    def replace(self, sensor_id: str, value: T) -> tuple[int, T]:
        index = 0
        node = self.head
        while node is not None:
            if node.value["id"] == sensor_id:
                previous = node.value
                node.value = value
                return index, previous
            index += 1
            node = node.next
        raise KeyError(sensor_id)

    def get(self, sensor_id: str) -> T | None:
        node = self.head
        while node is not None:
            if node.value["id"] == sensor_id:
                return node.value
            node = node.next
        return None

    def to_list(self) -> list[T]:
        values = []
        node = self.head
        while node is not None:
            values.append(node.value)
            node = node.next
        return values

    def _node_at(self, index: int) -> _ListNode[T]:
        node = self.head
        for _ in range(index):
            if node is None:
                raise IndexError("Linked list index out of range.")
            node = node.next
        if node is None:
            raise IndexError("Linked list index out of range.")
        return node


@dataclass
class _QueueNode(Generic[T]):
    value: T
    next: "_QueueNode[T] | None" = None


class AlertQueue(Generic[T]):
    def __init__(self) -> None:
        self.front: _QueueNode[T] | None = None
        self.rear: _QueueNode[T] | None = None
        self.size = 0

    def enqueue(self, value: T) -> None:
        node = _QueueNode(value)
        if self.rear is None:
            self.front = self.rear = node
        else:
            self.rear.next = node
            self.rear = node
        self.size += 1

    def dequeue(self) -> T:
        if self.front is None:
            raise IndexError("Cannot dequeue from an empty queue.")
        value = self.front.value
        self.front = self.front.next
        if self.front is None:
            self.rear = None
        self.size -= 1
        return value

    def to_list(self) -> list[T]:
        values = []
        node = self.front
        while node is not None:
            values.append(node.value)
            node = node.next
        return values


class ActionStack(Generic[T]):
    def __init__(self, capacity: int = 50) -> None:
        self._items: deque[T] = deque(maxlen=capacity)

    def push(self, value: T) -> None:
        self._items.append(value)

    def pop(self) -> T:
        if not self._items:
            raise IndexError("Cannot undo when the action stack is empty.")
        return self._items.pop()

    def __len__(self) -> int:
        return len(self._items)


class CircularArray(Generic[T]):
    def __init__(self, capacity: int = 24, values: list[T] | None = None) -> None:
        if capacity <= 0:
            raise ValueError("Circular array capacity must be positive.")
        self.capacity = capacity
        self._items: list[T | None] = [None] * capacity
        self._start = 0
        self._size = 0
        for value in (values or [])[-capacity:]:
            self.append(value)

    def append(self, value: T) -> None:
        index = (self._start + self._size) % self.capacity
        self._items[index] = value
        if self._size < self.capacity:
            self._size += 1
        else:
            self._start = (self._start + 1) % self.capacity

    def to_list(self) -> list[T]:
        return [
            self._items[(self._start + index) % self.capacity]
            for index in range(self._size)
        ]

    def trend(self, threshold: float = 0.02) -> str:
        values = self.to_list()
        if len(values) < 2:
            return "stabil"
        first, last = float(values[0]), float(values[-1])
        delta = last - first
        scale = max(abs(first), 1.0)
        if abs(delta) / scale <= threshold:
            return "stabil"
        return "naik" if delta > 0 else "turun"


def merge_sort(items: list[T], key) -> list[T]:
    if len(items) <= 1:
        return items[:]
    middle = len(items) // 2
    left = merge_sort(items[:middle], key)
    right = merge_sort(items[middle:], key)
    merged = []
    left_index = right_index = 0
    while left_index < len(left) and right_index < len(right):
        if key(left[left_index]) <= key(right[right_index]):
            merged.append(left[left_index])
            left_index += 1
        else:
            merged.append(right[right_index])
            right_index += 1
    return merged + left[left_index:] + right[right_index:]


def binary_search(items: list[T], target_id: str) -> T | None:
    low, high = 0, len(items) - 1
    while low <= high:
        middle = (low + high) // 2
        sensor_id = items[middle]["id"]
        if sensor_id == target_id:
            return items[middle]
        if sensor_id < target_id:
            low = middle + 1
        else:
            high = middle - 1
    return None


def linear_search(items: list[T], query: str) -> list[T]:
    normalized = query.casefold()
    return [
        item
        for item in items
        if normalized in item["name"].casefold()
        or normalized in item["plot_name"].casefold()
        or normalized in item["metric_label"].casefold()
    ]
