import { Order, OrderStatus, Transaction, User, UserType, WoredaScore, UserScore } from "../types";

export type OrderEvent = 
  | 'ACCEPTED'
  | 'ARRIVING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'PRICE_PROPOSAL_SUBMITTED'
  | 'PRICE_PROPOSAL_DECIDED';

export interface OrderTransitionContext {
  order: Order;
  oldStatus: OrderStatus;
  newStatus: OrderStatus;
  actor: string;
  driverId?: string;
  price?: number;
  paymentMethod?: 'CASH' | 'TELEBIRR' | 'CREDIT';
  reason?: string;
}

export type OrderEventListener = (context: OrderTransitionContext) => void | Promise<void>;

// 1. Thread-Safe and Sequence-Guaranteed Event Dispatcher
class OrderEventDispatcher {
  private listeners: Record<string, OrderEventListener[]> = {};

  public subscribe(event: OrderEvent, listener: OrderEventListener) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  public async dispatch(event: OrderEvent, context: OrderTransitionContext): Promise<void> {
    const list = this.listeners[event] || [];
    console.log(`[OrderEventDispatcher] Dispatching ${event} for order ${context.order.id}`);
    
    // Sequence listeners sequentially to prevent race conditions and CQRS storm conflicts
    for (const listener of list) {
      try {
        await listener(context);
      } catch (err) {
        console.error(`[OrderEventDispatcher] Error in listener for event ${event}:`, err);
      }
    }
  }
}

export const orderEventDispatcher = new OrderEventDispatcher();

// 2. State Transition Map (Adheres to strict finite state machine boundaries)
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.ACCEPTED, OrderStatus.CANCELLED, OrderStatus.GROUPED],
  [OrderStatus.ACCEPTED]: [OrderStatus.ARRIVING, OrderStatus.CANCELLED, OrderStatus.PENDING, OrderStatus.COMPLETED],
  [OrderStatus.ARRIVING]: [OrderStatus.COMPLETED, OrderStatus.CANCELLED, OrderStatus.PENDING],
  [OrderStatus.COMPLETED]: [], // Terminal state - no transitions allowed (Terminal state locking)
  [OrderStatus.CANCELLED]: [], // Terminal state - no transitions allowed
  [OrderStatus.GROUPED]: [OrderStatus.ACCEPTED, OrderStatus.PENDING, OrderStatus.CANCELLED]
};

// 3. Structured State Transition Engine to prevent Event Storm Risks
export class OrderStateTransitionEngine {
  /**
   * Validates if a state transition is permitted by the state machine rules.
   */
  public static isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
    const allowed = VALID_TRANSITIONS[from];
    return allowed ? allowed.includes(to) : false;
  }

  /**
   * Executes a status transition safely, validating permission, writing history, and sequencing cascades.
   */
  public static async transition(
    order: Order,
    newStatus: OrderStatus,
    actor: string,
    additionalCtx?: Partial<OrderTransitionContext>
  ): Promise<{ success: boolean; updatedOrder: Order; error?: string }> {
    const oldStatus = order.status;

    // Strict validation check
    if (oldStatus === newStatus) {
      return { success: true, updatedOrder: order };
    }

    if (!this.isValidTransition(oldStatus, newStatus)) {
      return { 
        success: false, 
        updatedOrder: order, 
        error: `Invalid transition from ${oldStatus} to ${newStatus}` 
      };
    }

    // Build the updated order state
    const updatedOrder: Order = {
      ...order,
      status: newStatus,
      completedAt: newStatus === OrderStatus.COMPLETED ? Date.now() : order.completedAt,
      acceptedAt: newStatus === OrderStatus.ACCEPTED ? Date.now() : order.acceptedAt,
      driverId: additionalCtx?.driverId !== undefined ? additionalCtx.driverId : order.driverId,
      price: additionalCtx?.price !== undefined ? additionalCtx.price : order.price,
      paymentMethod: additionalCtx?.paymentMethod !== undefined ? additionalCtx.paymentMethod : order.paymentMethod,
      history: [
        ...(order.history || []),
        {
          timestamp: Date.now(),
          action: `Status transitioned from ${oldStatus} to ${newStatus} (${additionalCtx?.reason || 'System Update'})`,
          actor: actor,
          status: newStatus
        }
      ]
    };

    const ctx: OrderTransitionContext = {
      order: updatedOrder,
      oldStatus,
      newStatus,
      actor,
      ...additionalCtx
    };

    // Dispatch transition events sequentially to avoid concurrent state computation overlaps
    if (newStatus === OrderStatus.ACCEPTED) {
      await orderEventDispatcher.dispatch('ACCEPTED', ctx);
    } else if (newStatus === OrderStatus.ARRIVING) {
      await orderEventDispatcher.dispatch('ARRIVING', ctx);
    } else if (newStatus === OrderStatus.COMPLETED) {
      await orderEventDispatcher.dispatch('COMPLETED', ctx);
    } else if (newStatus === OrderStatus.CANCELLED) {
      await orderEventDispatcher.dispatch('CANCELLED', ctx);
    } else if (oldStatus === OrderStatus.ACCEPTED && newStatus === OrderStatus.PENDING) {
      await orderEventDispatcher.dispatch('REJECTED', ctx);
    }

    return { success: true, updatedOrder };
  }
}
